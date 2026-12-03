/// User-facing network and API exceptions.
///
/// Ensures technical stack traces, database internals, and server paths
/// are never leaked into user-facing UI messages.
enum ApiExceptionType {
  noNetwork,
  serverUnreachable,
  connectTimeout,
  responseTimeout,
  badRequest,
  notFound,
  rateLimited,
  serverError,
  malformedResponse,
  invalidConfig,
  unknown,
}

class ApiException implements Exception {
  const ApiException({
    required this.type,
    required this.userMessage,
    this.statusCode,
    this.technicalDetail,
  });

  final ApiExceptionType type;
  final String userMessage;
  final int? statusCode;

  /// Internal detail kept for development/diagnostics; NEVER displayed to user.
  final String? technicalDetail;

  @override
  String toString() => userMessage;

  factory ApiException.noNetwork([String? detail]) {
    return ApiException(
      type: ApiExceptionType.noNetwork,
      userMessage:
          'No internet connection. Please check your network and try again.',
      technicalDetail: detail,
    );
  }

  factory ApiException.serverUnreachable([String? detail]) {
    return ApiException(
      type: ApiExceptionType.serverUnreachable,
      userMessage: 'Unable to reach the legal assistant backend. Please ensure the server is running.',
      technicalDetail: detail,
    );
  }

  factory ApiException.connectTimeout([String? detail]) {
    return ApiException(
      type: ApiExceptionType.connectTimeout,
      userMessage:
          'Connection to the legal assistant timed out. Please try again.',
      technicalDetail: detail,
    );
  }

  factory ApiException.responseTimeout([String? detail]) {
    return ApiException(
      type: ApiExceptionType.responseTimeout,
      userMessage: 'The legal assistant is taking longer than expected to process your question. Please try again.',
      technicalDetail: detail,
    );
  }

  factory ApiException.badRequest(String message, {int? code, String? detail}) {
    return ApiException(
      type: ApiExceptionType.badRequest,
      statusCode: code ?? 400,
      userMessage: message.isNotEmpty ? message : 'Invalid request.',
      technicalDetail: detail,
    );
  }

  factory ApiException.notFound([String? detail]) {
    return ApiException(
      type: ApiExceptionType.notFound,
      statusCode: 404,
      userMessage: 'The requested service endpoint could not be found.',
      technicalDetail: detail,
    );
  }

  factory ApiException.serverError({int? code, String? detail}) {
    return ApiException(
      type: ApiExceptionType.serverError,
      statusCode: code ?? 500,
      userMessage: 'The legal assistant encountered an unexpected server error. Please try again later.',
      technicalDetail: detail,
    );
  }

  factory ApiException.malformedResponse([String? detail]) {
    return ApiException(
      type: ApiExceptionType.malformedResponse,
      userMessage: 'Received an invalid response from the server.',
      technicalDetail: detail,
    );
  }

  factory ApiException.invalidConfig(String message) {
    return ApiException(
      type: ApiExceptionType.invalidConfig,
      userMessage: message,
    );
  }
}
