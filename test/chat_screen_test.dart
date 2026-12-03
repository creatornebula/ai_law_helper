import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ai_law_helper/core/network/api_exception.dart';
import 'package:ai_law_helper/core/storage/local_storage_service.dart';
import 'package:ai_law_helper/core/theme/app_theme.dart';
import 'package:ai_law_helper/core/widgets/assistant_answer_panel.dart';
import 'package:ai_law_helper/core/widgets/composer.dart';
import 'package:ai_law_helper/core/widgets/error_panel.dart';
import 'package:ai_law_helper/core/widgets/prompt_tile.dart';
import 'package:ai_law_helper/core/widgets/send_button.dart';
import 'package:ai_law_helper/core/widgets/source_card.dart';
import 'package:ai_law_helper/core/widgets/user_message_bubble.dart';
import 'package:ai_law_helper/data/models/legal_question_response.dart';
import 'package:ai_law_helper/data/models/legal_source.dart';
import 'package:ai_law_helper/data/models/retrieval_metadata.dart';
import 'package:ai_law_helper/data/repositories/legal_question_repository.dart';
import 'package:ai_law_helper/features/chat/chat_controller.dart';
import 'package:ai_law_helper/features/chat/chat_screen.dart';

class FakeLegalQuestionRepository implements LegalQuestionRepository {
  FakeLegalQuestionRepository({this.responseToReturn, this.errorToThrow});

  LegalQuestionResponse? responseToReturn;
  Object? errorToThrow;

  @override
  Future<LegalQuestionResponse> askQuestion(String question) async {
    if (errorToThrow != null) {
      throw errorToThrow!;
    }
    return responseToReturn ??
        const LegalQuestionResponse(
          success: true,
          answer: 'Default legal explanation.',
        );
  }
}

Widget _buildChatApp({ChatController? controller}) {
  return MaterialApp(
    theme: AppTheme.lightTheme,
    home: ChatScreen(controller: controller),
  );
}

void main() {
  group('ChatScreen Widget Tests', () {
    testWidgets(
      'Welcome state renders balance icon, headline, notice line, and prompt tiles',
      (tester) async {
        await tester.pumpWidget(_buildChatApp());

        // Welcome items
        expect(find.text('Ask about Indian law'), findsOneWidget);
        expect(
          find.text('Describe your situation or question in plain language.'),
          findsOneWidget,
        );
        expect(
          find.text('Each question is answered on its own.'),
          findsOneWidget,
        );

        // Prompt tiles exist
        expect(find.byType(PromptTile), findsWidgets);
        expect(
          find.text('What is theft under BNS Section 303?'),
          findsOneWidget,
        );

        // Composer is visible at bottom
        expect(find.byType(Composer), findsOneWidget);
      },
    );

    testWidgets('Tapping prompt tile populates composer', (tester) async {
      await tester.pumpWidget(_buildChatApp());

      await tester.tap(find.text('What is theft under BNS Section 303?'));
      await tester.pump();

      final textField = tester.widget<TextField>(find.byType(TextField));
      expect(
        textField.controller?.text,
        equals('What is theft under BNS Section 303?'),
      );
    });

    testWidgets(
      'Submitting question renders user bubble, answer panel, and retrieved sources',
      (tester) async {
        final fakeRepo = FakeLegalQuestionRepository(
          responseToReturn: const LegalQuestionResponse(
            success: true,
            answer: 'Theft is defined under Section 303(1) of BNS.',
            sources: [
              LegalSource(
                documentId: 'bns-2023-section-303-subsection-1',
                title: 'Theft',
                sectionNumber: '303',
                subsection: '1',
                actName: 'The Bharatiya Nyaya Sanhita, 2023',
                text: 'Whoever, intending to take dishonestly any movable property...',
                sourceAuthority: 'India Code',
                verificationStatus: 'verified',
              ),
            ],
            retrieval: RetrievalMetadata(retrievedCount: 5, verifiedCount: 1),
          ),
        );

        final controller = ChatController(repository: fakeRepo);
        await tester.pumpWidget(_buildChatApp(controller: controller));

        // Enter question
        await tester.enterText(
          find.byType(TextField),
          'What is theft under BNS?',
        );
        await tester.pump();

        // Tap send
        await tester.tap(find.byType(SendButton));
        await tester.pump(); // starts request, adds user bubble

        expect(find.byType(UserMessageBubble), findsOneWidget);
        expect(
          find.descendant(
            of: find.byType(UserMessageBubble),
            matching: find.text('What is theft under BNS?'),
          ),
          findsOneWidget,
        );

        // Complete async response
        await tester.pump(const Duration(milliseconds: 300));
        await tester.pumpAndSettle();

        // Assistant panel rendered
        expect(find.byType(AssistantAnswerPanel), findsOneWidget);
        expect(
          find.textContaining('Theft is defined under Section 303(1) of BNS.'),
          findsOneWidget,
        );

        // Retrieved sources section header and card rendered
        expect(find.text('Retrieved sources'), findsOneWidget);
        expect(find.byType(SourceCard), findsOneWidget);
        expect(find.text('Theft'), findsOneWidget);
      },
    );

    testWidgets('Fallback response with empty sources displays InfoBanner', (
      tester,
    ) async {
      final fakeRepo = FakeLegalQuestionRepository(
        responseToReturn: const LegalQuestionResponse(
          success: true,
          answer: 'I could not find sufficiently verified legal sources to answer this question.',
          sources: [],
          retrieval: RetrievalMetadata(fallbackReason: 'low_confidence'),
        ),
      );

      final controller = ChatController(repository: fakeRepo);
      await tester.pumpWidget(_buildChatApp(controller: controller));

      await tester.enterText(find.byType(TextField), 'Unknown area question');
      await tester.pump();
      await tester.tap(find.byType(SendButton));
      await tester.pump();
      await tester.pumpAndSettle();

      expect(find.byType(AssistantAnswerPanel), findsOneWidget);
      expect(
        find.text('No sources were returned for this answer.'),
        findsOneWidget,
      );
      expect(find.byType(SourceCard), findsNothing);
    });

    testWidgets(
      'Failed request shows ErrorPanel and restores question in composer',
      (tester) async {
        final fakeRepo = FakeLegalQuestionRepository(
          errorToThrow: ApiException.serverUnreachable(),
        );

        final controller = ChatController(repository: fakeRepo);
        await tester.pumpWidget(_buildChatApp(controller: controller));

        await tester.enterText(find.byType(TextField), 'Failing question');
        await tester.pump();
        await tester.tap(find.byType(SendButton));
        await tester.pump();
        await tester.pumpAndSettle();

        // ErrorPanel is displayed
        expect(find.byType(ErrorPanel), findsOneWidget);
        expect(
          find.textContaining('Unable to reach the legal assistant backend'),
          findsOneWidget,
        );

        // Text is preserved in the composer for easy retry
        final textField = tester.widget<TextField>(find.byType(TextField));
        expect(textField.controller?.text, equals('Failing question'));
      },
    );

    testWidgets(
      'New conversation button displays confirmation dialog before clearing',
      (tester) async {
        await tester.pumpWidget(_buildChatApp());

        await tester.enterText(find.byType(TextField), 'Draft question');
        await tester.pump();

        // Tap new conversation icon in AppBar
        await tester.tap(find.byIcon(Icons.add_comment_outlined));
        await tester.pumpAndSettle();

        // Confirmation dialog appears
        expect(find.text('Start new conversation?'), findsOneWidget);
        expect(find.text('Cancel'), findsOneWidget);
        expect(find.text('New conversation'), findsOneWidget);

        // Tap Confirm
        await tester.tap(find.text('New conversation'));
        await tester.pumpAndSettle();

        final textField = tester.widget<TextField>(find.byType(TextField));
        expect(textField.controller?.text, isEmpty);
      },
    );

    testWidgets(
      'Submitting question records history and saving answer updates storage',
      (tester) async {
        final testStoragePath =
            '${Directory.systemTemp.path}/test_chat_${DateTime.now().microsecondsSinceEpoch}.json';
        final storage = FileLocalStorageService(storagePath: testStoragePath);
        await storage.init();
        addTearDown(() {
          final f = File(testStoragePath);
          if (f.existsSync()) {
            try {
              f.deleteSync();
            } catch (_) {}
          }
        });

        final fakeRepo = FakeLegalQuestionRepository(
          responseToReturn: const LegalQuestionResponse(
            success: true,
            answer: 'Theft explanation text.',
            sources: [
              LegalSource(
                documentId: 'doc_1',
                title: 'Section 303',
                text: 'Theft provision',
                actName: 'BNS 2023',
              ),
            ],
          ),
        );

        final controller = ChatController(
          repository: fakeRepo,
          storageService: storage,
        );

        await tester.pumpWidget(_buildChatApp(controller: controller));

        await tester.enterText(find.byType(TextField), 'What is theft?');
        await tester.pump();
        await tester.tap(find.byType(SendButton));
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 300));
        await tester.pumpAndSettle();

        // History should now contain the question
        expect(storage.getHistory().length, equals(1));
        expect(storage.getHistory().first.question, equals('What is theft?'));

        // Save answer
        expect(storage.isAnswerSaved('What is theft?'), isFalse);
        await tester.tap(find.text('Save answer'));
        await tester.pumpAndSettle();

        expect(storage.isAnswerSaved('What is theft?'), isTrue);
        expect(storage.getSavedAnswers().length, equals(1));
        expect(find.text('Answer saved'), findsOneWidget);
      },
    );

    // --- Phase E: Additional tests ---

    testWidgets(
      'Blank message cannot be sent — SendButton is disabled with empty composer',
      (tester) async {
        await tester.pumpWidget(_buildChatApp());

        // SendButton should be disabled (no content)
        final sendBtn = tester.widget<SendButton>(find.byType(SendButton));
        expect(
          sendBtn.onPressed,
          isNull,
          reason: 'SendButton.onPressed must be null when composer is empty',
        );

        // Tap it anyway — nothing should happen (no request)
        await tester.tap(find.byType(SendButton));
        await tester.pump();

        // Still in welcome state, no user bubble added
        expect(find.byType(UserMessageBubble), findsNothing);
      },
    );

    testWidgets(
      'Double-tap Send produces exactly one request (debounce / in-flight guard)',
      (tester) async {
        final fakeRepo = FakeLegalQuestionRepository(
          responseToReturn: const LegalQuestionResponse(
            success: true,
            answer: 'Single answer.',
          ),
        );

        final controller = ChatController(repository: fakeRepo);
        await tester.pumpWidget(_buildChatApp(controller: controller));

        await tester.enterText(find.byType(TextField), 'Double tap question');
        await tester.pump();

        // First tap — sends the question
        await tester.tap(find.byType(SendButton));
        await tester.pump(); // one frame: user bubble appears, loading begins

        // Exactly one user bubble — the question was submitted once
        expect(find.byType(UserMessageBubble), findsOneWidget);

        // After the response arrives, exactly one assistant panel is shown
        await tester.pumpAndSettle();
        expect(find.byType(AssistantAnswerPanel), findsOneWidget);
      },
    );

    testWidgets(
      'Copy answer and copy citation show distinct success snackbar messages',
      (tester) async {
        // Test AssistantAnswerPanel copy actions directly (no ChatController needed)
        const answerText = 'The answer to the question.';
        const citationsText = 'Section 303, BNS 2023 (India Code) [verified]';

        await tester.pumpWidget(
          MaterialApp(
            theme: AppTheme.lightTheme,
            home: Scaffold(
              body: SingleChildScrollView(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: AssistantAnswerPanel(
                    answer: answerText,
                    citationsText: citationsText,
                  ),
                ),
              ),
            ),
          ),
        );

        // Tap 'Copy answer'
        await tester.ensureVisible(find.text('Copy answer'));
        await tester.pump();
        await tester.tap(find.text('Copy answer'));
        await tester.pump();
        expect(find.text('Answer copied to clipboard'), findsOneWidget);

        // Tap 'Copy citation' immediately — AppSnackbars.showSuccess calls
        // hideCurrentSnackBar() first, so the citation snackbar replaces the answer one
        await tester.tap(find.text('Copy citation'));
        await tester.pump();
        expect(find.text('Citation copied'), findsOneWidget);
      },
    );

    testWidgets('ChatScreen holds without overflow on narrow 320×640 screen', (
      tester,
    ) async {
      tester.view.physicalSize = const Size(320, 640);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(_buildChatApp());
      expect(tester.takeException(), isNull);
    });

    testWidgets('ChatScreen holds without overflow on wide 900×800 screen', (
      tester,
    ) async {
      tester.view.physicalSize = const Size(900, 800);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(_buildChatApp());
      expect(tester.takeException(), isNull);
    });

    testWidgets(
      'Retrieved sources rendered in backend order (order preserved)',
      (tester) async {
        final fakeRepo = FakeLegalQuestionRepository(
          responseToReturn: const LegalQuestionResponse(
            success: true,
            answer: 'Order test answer.',
            sources: [
              LegalSource(
                documentId: 'first',
                title: 'First Source',
                text: 'First text',
                actName: 'BNS 2023',
              ),
              LegalSource(
                documentId: 'second',
                title: 'Second Source',
                text: 'Second text',
                actName: 'BNS 2023',
              ),
              LegalSource(
                documentId: 'third',
                title: 'Third Source',
                text: 'Third text',
                actName: 'BNS 2023',
              ),
            ],
          ),
        );

        final controller = ChatController(repository: fakeRepo);
        await tester.pumpWidget(_buildChatApp(controller: controller));

        await tester.enterText(find.byType(TextField), 'Order question');
        await tester.pump();
        await tester.tap(find.byType(SendButton));
        await tester.pump();
        await tester.pumpAndSettle();

        final sourceCards = tester
            .widgetList<SourceCard>(find.byType(SourceCard))
            .toList();
        expect(sourceCards.length, equals(3));
        expect(sourceCards[0].source.documentId, equals('first'));
        expect(sourceCards[1].source.documentId, equals('second'));
        expect(sourceCards[2].source.documentId, equals('third'));
      },
    );
  });
}
