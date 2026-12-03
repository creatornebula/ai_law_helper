import 'dart:async';
import 'dart:convert';
import 'dart:io';

import '../config/api_config.dart';
import 'api_exception.dart';

/// Function signature for executing HTTP POST requests.
typedef HttpPostHandler = Future<Map<String, dynamic>> Function(
  Uri uri,
  Map<String, dynamic> body,
);

/// Function signature for checking HTTP health status.
typedef HttpHealthHandler = Future<bool> Function();

/// Concrete API Client communicating with the Node.js backend.
/// Uses Dart's built-in [HttpClient] with zero external dependencies.
class ApiClient {
  ApiClient({String? baseUrl, this.customPostHandler, this.customHealthHandler})
    : _baseUrlOverride = baseUrl;

  final String? _baseUrlOverride;
  final HttpPostHandler? customPostHandler;
  final HttpHealthHandler? customHealthHandler;

  String get effectiveBaseUrl => _baseUrlOverride ?? ApiConfig.baseUrl;

  /// Sends a POST request to the specified endpoint with a JSON body.
  Future<Map<String, dynamic>> post(
    String endpoint,
    Map<String, dynamic> body,
  ) async {
    // 1. Validate Base URL
    final configError = ApiConfig.validateBaseUrl(effectiveBaseUrl);
    if (configError != null) {
      throw ApiException.invalidConfig(configError);
    }

    final fullUri = Uri.parse('$effectiveBaseUrl$endpoint');

    // 2. If a custom post handler is injected (e.g. for mock tests), use it
    final handler = customPostHandler;
    if (handler != null) {
      return handler(fullUri, body);
    }

    // 3. Built-in dart:io HttpClient execution
    HttpClient? client;
    try {
      client = HttpClient();
      client.connectionTimeout = ApiConfig.connectTimeout;

      final request = await client
          .postUrl(fullUri)
          .timeout(
            ApiConfig.connectTimeout,
            onTimeout: () => throw TimeoutException('Connection timed out'),
          );

      request.headers.contentType = ContentType.json;
      request.write(jsonEncode(body));

      final response = await request.close().timeout(
        ApiConfig.responseTimeout,
        onTimeout: () => throw TimeoutException('Response timed out'),
      );

      final responseBody = await response
          .transform(utf8.decoder)
          .join()
          .timeout(
            ApiConfig.responseTimeout,
            onTimeout: () => throw TimeoutException('Read response timed out'),
          );

      Map<String, dynamic> jsonMap;
      try {
        final decoded = jsonDecode(responseBody);
        if (decoded is! Map<String, dynamic>) {
          throw const FormatException('Expected JSON object in response');
        }
        jsonMap = decoded;
      } catch (e) {
        if (response.statusCode >= 400) {
          _mapHttpError(response.statusCode, responseBody);
        }
        throw ApiException.malformedResponse(e.toString());
      }

      if (response.statusCode >= 200 && response.statusCode < 300) {
        return jsonMap;
      }

      final errorMessage = jsonMap['error']?.toString() ?? 'Request failed';
      _mapHttpError(response.statusCode, errorMessage);
    } on SocketException catch (e) {
      if (e.osError != null &&
          (e.osError!.errorCode == 111 ||
              e.osError!.errorCode == 10061 ||
              e.message.contains('Connection refused'))) {
        throw ApiException.serverUnreachable(e.message);
      }
      throw ApiException.noNetwork(e.message);
    } on TimeoutException catch (e) {
      if (e.message?.contains('Connection') == true) {
        throw ApiException.connectTimeout(e.message);
      }
      throw ApiException.responseTimeout(e.message);
    } on FormatException catch (e) {
      throw ApiException.malformedResponse(e.message);
    } on ApiException {
      rethrow;
    } catch (e) {
      throw ApiException(
        type: ApiExceptionType.unknown,
        userMessage:
            'An unexpected error occurred while communicating with the server.',
        technicalDetail: e.toString(),
      );
    } finally {
      client?.close(force: true);
    }
  }

  /// Checks whether the backend server is reachable at `/api/health`.
  Future<bool> checkHealth() async {
    final configError = ApiConfig.validateBaseUrl(effectiveBaseUrl);
    if (configError != null) return false;

    if (customHealthHandler != null) {
      return customHealthHandler!();
    }

    if (customPostHandler != null) {
      return true;
    }

    HttpClient? client;
    try {
      client = HttpClient();
      client.connectionTimeout = const Duration(seconds: 3);
      final request = await client
          .getUrl(Uri.parse('$effectiveBaseUrl/api/health'))
          .timeout(const Duration(seconds: 3));
      final response = await request.close().timeout(
        const Duration(seconds: 3),
      );
      return response.statusCode == 200;
    } catch (_) {
      return false;
    } finally {
      client?.close(force: true);
    }
  }

  Never _mapHttpError(int statusCode, String message) {
    if (statusCode == 400) {
      throw ApiException.badRequest(message, code: 400);
    }
    if (statusCode == 404) {
      throw ApiException.notFound(message);
    }
    if (statusCode >= 500) {
      throw ApiException.serverError(code: statusCode, detail: message);
    }
    throw ApiException.badRequest(message, code: statusCode);
  }
}
