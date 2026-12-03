import 'package:flutter_test/flutter_test.dart';
import 'package:ai_law_helper/core/config/api_config.dart';
import 'package:ai_law_helper/core/network/api_client.dart';
import 'package:ai_law_helper/core/network/api_exception.dart';
import 'package:ai_law_helper/data/repositories/legal_question_repository.dart';

void main() {
  group('ApiClient and LegalQuestionRepository', () {
    test('ApiClient successfully posts and parses valid response', () async {
      final client = ApiClient(
        baseUrl: 'http://localhost:3000',
        customPostHandler: (uri, body) async {
          expect(uri.path, equals('/api/legal/question'));
          expect(body['question'], equals('What is theft?'));
          return {
            'success': true,
            'answer': 'Theft is defined under Section 303.',
            'sources': [],
            'retrieval': {
              'retrievedCount': 1,
              'verifiedCount': 1,
              'confidence': 0.8,
              'fallbackReason': null,
            },
          };
        },
      );

      final repo = LegalQuestionRepositoryImpl(client: client);
      final response = await repo.askQuestion('What is theft?');

      expect(response.success, isTrue);
      expect(response.answer, equals('Theft is defined under Section 303.'));
    });

    test(
      'LegalQuestionRepository rejects blank questions before network call',
      () async {
        final repo = LegalQuestionRepositoryImpl();

        expect(
          () => repo.askQuestion('   '),
          throwsA(
            isA<ApiException>().having(
              (e) => e.type,
              'type',
              equals(ApiExceptionType.badRequest),
            ),
          ),
        );
      },
    );

    test(
      'LegalQuestionRepository rejects questions exceeding 1000 characters',
      () async {
        final repo = LegalQuestionRepositoryImpl();
        final longQuestion = 'a' * 1001;

        expect(
          () => repo.askQuestion(longQuestion),
          throwsA(
            isA<ApiException>().having(
              (e) => e.type,
              'type',
              equals(ApiExceptionType.badRequest),
            ),
          ),
        );
      },
    );

    test('ApiClient maps backend 400 error message cleanly', () async {
      final client = ApiClient(
        baseUrl: 'http://localhost:3000',
        customPostHandler: (uri, body) async {
          throw ApiException.badRequest('Legal question is required.');
        },
      );

      final repo = LegalQuestionRepositoryImpl(client: client);

      expect(
        () => repo.askQuestion('Short'),
        throwsA(
          isA<ApiException>().having(
            (e) => e.userMessage,
            'userMessage',
            equals('Legal question is required.'),
          ),
        ),
      );
    });

    test('ApiClient maps 500 error to user-friendly message without leaking internals', () async {
      final client = ApiClient(
        baseUrl: 'http://localhost:3000',
        customPostHandler: (uri, body) async {
          throw ApiException.serverError(
            code: 500,
            detail: 'DATABASE_TIMEOUT_STACK_TRACE',
          );
        },
      );

      final repo = LegalQuestionRepositoryImpl(client: client);

      expect(
        () => repo.askQuestion('Valid query'),
        throwsA(
          isA<ApiException>().having(
            (e) => e.userMessage,
            'userMessage',
            contains('unexpected server error'),
          ),
        ),
      );
    });

    test('ApiClient maps timeout cleanly', () async {
      final client = ApiClient(
        baseUrl: 'http://localhost:3000',
        customPostHandler: (uri, body) async {
          throw ApiException.responseTimeout();
        },
      );

      final repo = LegalQuestionRepositoryImpl(client: client);

      expect(
        () => repo.askQuestion('Valid query'),
        throwsA(
          isA<ApiException>().having(
            (e) => e.type,
            'type',
            equals(ApiExceptionType.responseTimeout),
          ),
        ),
      );
    });

    test('ApiConfig rejects invalid URL strings', () {
      expect(ApiConfig.validateBaseUrl(''), isNotNull);
      expect(ApiConfig.validateBaseUrl('not-a-valid-url'), isNotNull);
      expect(ApiConfig.validateBaseUrl('ftp://example.com'), isNotNull);
      expect(ApiConfig.validateBaseUrl('http://10.0.2.2:3000'), isNull);
      expect(ApiConfig.validateBaseUrl('https://api.ailawhelper.in'), isNull);
    });
  });
}
