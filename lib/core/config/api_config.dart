import 'package:flutter/foundation.dart';

/// Configuration for backend API connectivity.
///
/// Reads the base URL from `--dart-define=API_BASE_URL=...`.
/// Enforces HTTPS in release mode.
class ApiConfig {
  ApiConfig._();

  static const String _rawBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: '',
  );

  /// Default local endpoints for development when dart-define is omitted.
  static String get defaultDevBaseUrl {
    if (kIsWeb) return 'http://localhost:3000';
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        // Android Emulator maps 10.0.2.2 to the host loopback.
        return 'http://10.0.2.2:3000';
      default:
        return 'http://localhost:3000';
    }
  }

  /// The active base URL.
  static String get baseUrl {
    if (_rawBaseUrl.isNotEmpty) {
      return _rawBaseUrl;
    }
    if (kReleaseMode) {
      return '';
    }
    return defaultDevBaseUrl;
  }

  /// Validates the base URL and returns an error message if invalid, or null if valid.
  static String? validateBaseUrl([String? urlToValidate]) {
    final candidate = urlToValidate ?? baseUrl;

    if (candidate.isEmpty) {
      if (kReleaseMode) {
        return 'API_BASE_URL is not configured for release build.';
      }
      return 'API_BASE_URL is missing. Please run with --dart-define=API_BASE_URL=...';
    }

    final uri = Uri.tryParse(candidate);
    if (uri == null || !uri.hasScheme || !uri.hasAuthority) {
      return 'API_BASE_URL "$candidate" is not a valid URL.';
    }

    // Release mode strictly requires HTTPS.
    if (kReleaseMode && uri.scheme != 'https') {
      return 'Release builds strictly require an HTTPS endpoint. Given: $candidate';
    }

    if (uri.scheme != 'http' && uri.scheme != 'https') {
      return 'API_BASE_URL must use HTTP or HTTPS scheme. Given: ${uri.scheme}';
    }

    return null;
  }

  /// Endpoint paths
  static const String questionEndpoint = '/api/legal/question';
  static const String healthEndpoint = '/api/health';

  /// Timeouts
  static const Duration connectTimeout = Duration(seconds: 15);
  static const Duration responseTimeout = Duration(seconds: 240);

  /// Max characters for question input
  static const int maxQuestionLength = 1000;
}
