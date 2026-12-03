import 'package:flutter_test/flutter_test.dart';
import 'package:ai_law_helper/data/models/legal_question_request.dart';
import 'package:ai_law_helper/data/models/legal_question_response.dart';
import 'package:ai_law_helper/data/models/legal_source.dart';
import 'package:ai_law_helper/data/models/retrieval_metadata.dart';

void main() {
  group('Legal Data Models', () {
    test('LegalQuestionRequest serializes question', () {
      const request = LegalQuestionRequest(question: '  What is theft?  ');
      final json = request.toJson();
      expect(json['question'], equals('What is theft?'));
    });

    test('LegalSource parses complete contract schema correctly', () {
      final json = {
        'documentId': 'bns-2023-section-303-subsection-1',
        'sourceType': 'official_legislation',
        'authorityLevel': 'primary',
        'actName': 'The Bharatiya Nyaya Sanhita, 2023',
        'chapterNumber': 'XVII',
        'chapterTitle': 'OF OFFENCES AGAINST PROPERTY',
        'sectionNumber': '303',
        'subsection': '1',
        'title': 'Theft',
        'text': '(1) Whoever, intending to take dishonestly any movable property...',
        'relatedSections': ['bns-2023-section-303-subsection-2'],
        'jurisdiction': 'India',
        'language': 'en',
        'sourceAuthority': 'India Code',
        'sourceUrl': 'https://www.indiacode.nic.in/handle/123456789/20062',
        'effectiveFrom': '2024-07-01',
        'effectiveTo': null,
        'version': 'v1',
        'verificationStatus': 'verified',
        'rawSemanticScore': 0.7203,
        'semanticScore': 1.0,
        'rawKeywordScore': 12.5418,
        'keywordScore': 0.853,
        'rrfScore': 0.031,
        'hybridScore': 1.215,
        'retrievalSource': 'hybrid',
        'expandedFrom': null,
      };

      final source = LegalSource.fromJson(json);

      expect(source.documentId, equals('bns-2023-section-303-subsection-1'));
      expect(source.displayTitle, equals('Theft'));
      expect(
        source.displaySubtitle,
        equals('The Bharatiya Nyaya Sanhita, 2023 · Section 303(1)'),
      );
      expect(source.hasValidUrl, isTrue);
      expect(source.verificationStatus, equals('verified'));
      expect(source.citationText, contains('Section 303(1)'));
      expect(source.citationText, contains('India Code'));
    });

    test('LegalSource handles missing or null optional fields gracefully', () {
      final json = {
        'documentId': 'bns-custom-doc',
        'text': 'Bare minimum text.',
      };

      final source = LegalSource.fromJson(json);

      expect(source.documentId, equals('bns-custom-doc'));
      expect(source.text, equals('Bare minimum text.'));
      expect(source.actName, isNull);
      expect(source.chapterTitle, isNull);
      expect(source.sectionNumber, isNull);
      expect(source.sourceUrl, isNull);
      expect(source.hasValidUrl, isFalse);
      expect(source.displayTitle, equals('bns-custom-doc'));
      expect(source.displaySubtitle, isEmpty);
    });

    test(
      'LegalQuestionResponse parses standard success response with sources',
      () {
        final json = {
          'success': true,
          'answer': 'Under Section 303 of BNS, theft is defined as...',
          'sources': [
            {
              'documentId': 'bns-2023-section-303',
              'sectionNumber': '303',
              'title': 'Theft',
              'text': 'Statutory text',
              'actName': 'The Bharatiya Nyaya Sanhita, 2023',
            },
          ],
          'retrieval': {
            'retrievedCount': 5,
            'verifiedCount': 1,
            'confidence': 0.75,
            'fallbackReason': null,
          },
          'model': 'qwen3:4b',
        };

        final response = LegalQuestionResponse.fromJson(json);

        expect(response.success, isTrue);
        expect(
          response.answer,
          equals('Under Section 303 of BNS, theft is defined as...'),
        );
        expect(response.hasSources, isTrue);
        expect(response.isFallback, isFalse);
        expect(response.sources.length, equals(1));
        expect(response.retrieval.confidence, equals(0.75));
      },
    );

    test('LegalQuestionResponse correctly flags safe fallback responses', () {
      final json = {
        'success': true,
        'answer': 'I could not find sufficiently verified legal sources to answer this question.',
        'sources': [],
        'retrieval': {
          'retrievedCount': 3,
          'verifiedCount': 0,
          'confidence': 0.25,
          'fallbackReason': 'low_confidence',
        },
        'model': null,
      };

      final response = LegalQuestionResponse.fromJson(json);

      expect(response.success, isTrue);
      expect(response.hasSources, isFalse);
      expect(response.isFallback, isTrue);
      expect(response.retrieval.fallbackReason, equals('low_confidence'));
    });

    test('RetrievalMetadata handles null or string numbers gracefully', () {
      final meta = RetrievalMetadata.fromJson({
        'retrievedCount': '10',
        'verifiedCount': '5',
        'confidence': '0.85',
        'fallbackReason': null,
      });

      expect(meta.retrievedCount, equals(10));
      expect(meta.verifiedCount, equals(5));
      expect(meta.confidence, equals(0.85));
      expect(meta.isFallback, isFalse);
    });

    // --- Phase E: Additional model edge-case tests ---

    test('LegalQuestionResponse handles very long legal answer gracefully', () {
      final longAnswer = 'Legal explanation. ' * 500; // ~9500 characters
      final response = LegalQuestionResponse(success: true, answer: longAnswer);
      expect(response.answer.length, greaterThan(9000));
      expect(response.sources, isEmpty);
    });

    test('LegalSource handles very long section name without truncation', () {
      const longTitle =
          'Section 303 Subsection (1): Whoever, intending to take dishonestly any movable property out of the possession of any person without that person\'s consent, moves that property in order to such taking, is said to commit theft';
      final source = LegalSource.fromJson({
        'documentId': 'long_title_doc',
        'title': longTitle,
        'actName': 'BNS 2023',
        'text': 'Content.',
        'verificationStatus': 'verified',
      });
      expect(source.title, equals(longTitle));
      expect(source.displayTitle, equals(longTitle));
    });

    test(
      'LegalSource.fromJson ignores unrecognised fields without throwing',
      () {
        final json = {
          'documentId': 'future_field_doc',
          'title': 'Test',
          'actName': 'BNS 2023',
          'text': 'Content.',
          'verificationStatus': 'pending',
          'unknownFutureField': {'nested': true},
          'anotherNewField': 12345,
        };
        // Must not throw
        expect(() => LegalSource.fromJson(json), returnsNormally);
        final source = LegalSource.fromJson(json);
        expect(source.documentId, equals('future_field_doc'));
      },
    );

    test(
      'LegalQuestionResponse.fromJson handles missing optional retrieval field',
      () {
        final response = LegalQuestionResponse.fromJson({
          'success': true,
          'answer': 'An answer without retrieval metadata.',
          'sources': [],
          // 'retrieval' deliberately absent — defaults to const RetrievalMetadata()
        });
        expect(response.success, isTrue);
        expect(response.answer, contains('without retrieval metadata'));
        // retrieval is non-nullable; defaults to const RetrievalMetadata() with retrievedCount=0
        expect(response.retrieval.retrievedCount, equals(0));
        expect(response.retrieval.isFallback, isFalse);
      },
    );
  });
}
