import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ai_law_helper/core/storage/local_storage_service.dart';
import 'package:ai_law_helper/core/theme/app_theme.dart';
import 'package:ai_law_helper/core/widgets/legal_list_row.dart';
import 'package:ai_law_helper/data/models/history_item.dart';
import 'package:ai_law_helper/data/models/legal_source.dart';
import 'package:ai_law_helper/data/models/saved_answer.dart';
import 'package:ai_law_helper/features/library/library_screen.dart';
import 'package:ai_law_helper/features/library/saved_answer_detail_view.dart';

void main() {
  group('LibraryScreen Widget Tests', () {
    late String testStoragePath;
    late FileLocalStorageService storage;

    setUp(() async {
      testStoragePath =
          '${Directory.systemTemp.path}/test_library_${DateTime.now().microsecondsSinceEpoch}.json';
      storage = FileLocalStorageService(storagePath: testStoragePath);
      await storage.init();
    });

    tearDown(() {
      final file = File(testStoragePath);
      if (file.existsSync()) {
        try {
          file.deleteSync();
        } catch (_) {}
      }
    });

    Widget buildTestWidget({LibraryTab initialTab = LibraryTab.saved}) {
      return MaterialApp(
        theme: AppTheme.lightTheme,
        home: LibraryScreen(storageService: storage, initialTab: initialTab),
      );
    }

    testWidgets(
      'Empty states render when storage has no saved or history items',
      (tester) async {
        await tester.pumpWidget(buildTestWidget());

        // Under Saved tab: shows empty state for saved
        expect(find.text('No saved answers'), findsOneWidget);
        expect(
          find.text(
            'Save answers from Ask AI to easily review them here later.',
          ),
          findsOneWidget,
        );
        expect(find.text('Ask a question'), findsOneWidget);

        // Switch to History segment
        await tester.tap(find.text('History'));
        await tester.pumpAndSettle();

        expect(find.text('No question history'), findsOneWidget);
        expect(
          find.text(
            'Questions you ask will appear here so you can easily revisit them.',
          ),
          findsOneWidget,
        );
        expect(find.text('Ask a question'), findsOneWidget);
      },
    );

    testWidgets(
      'Saved items render with date, badges, local banner, and tap opens detail view',
      (tester) async {
        final answer = SavedAnswer(
          id: 'saved_1',
          question: 'What is theft under BNS Section 303?',
          answer: 'Theft is defined as dishonest moving of movable property.',
          savedAt: DateTime(2026, 10, 11),
          sources: const [
            LegalSource(
              documentId: 'doc_1',
              title: 'Section 303',
              text: 'Theft provision text...',
              actName: 'BNS 2023',
            ),
            LegalSource(
              documentId: 'doc_2',
              title: 'Section 304',
              text: 'Snatching provision text...',
              actName: 'BNS 2023',
            ),
            LegalSource(
              documentId: 'doc_3',
              title: 'Section 305',
              text: 'Theft in dwelling provision...',
              actName: 'BNS 2023',
            ),
          ],
        );
        await storage.saveAnswer(answer);

        await tester.pumpWidget(buildTestWidget());

        // List row rendered
        expect(find.byType(LegalListRow), findsOneWidget);
        expect(
          find.text('What is theft under BNS Section 303?'),
          findsOneWidget,
        );
        expect(find.text('Saved on Oct 11, 2026'), findsOneWidget);
        expect(find.text('Section 303'), findsOneWidget);
        expect(find.text('Section 304'), findsOneWidget);
        expect(find.text('+1'), findsOneWidget); // +1 badge for 3rd source

        // Local-only persistence banner is shown at bottom
        expect(
          find.textContaining(
            'Saved answers are stored in the app\'s local storage',
          ),
          findsOneWidget,
        );
        expect(
          find.textContaining('Android Google Drive Auto Backup'),
          findsOneWidget,
        );

        // Tap list row to open SavedAnswerDetailView
        await tester.tap(find.byType(LegalListRow));
        await tester.pumpAndSettle();

        expect(find.byType(SavedAnswerDetailView), findsOneWidget);
        expect(find.text('Saved Answer'), findsOneWidget);
        expect(
          find.textContaining(
            'Saved answer from Oct 11, 2026. This was not freshly retrieved.',
          ),
          findsOneWidget,
        );
        expect(
          find.text(
            'Theft is defined as dishonest moving of movable property.',
          ),
          findsOneWidget,
        );
        expect(find.text('Retrieved sources'), findsOneWidget);
      },
    );

    testWidgets('Search field filters saved answers by text', (tester) async {
      final answer1 = SavedAnswer(
        id: 'saved_1',
        question: 'What is theft under BNS Section 303?',
        answer: 'Theft explanation.',
        savedAt: DateTime(2026, 10, 11),
      );
      final answer2 = SavedAnswer(
        id: 'saved_2',
        question: 'What is punishment for cheating under BNS Section 318?',
        answer: 'Cheating explanation.',
        savedAt: DateTime(2026, 10, 11),
      );
      await storage.saveAnswer(answer1);
      await storage.saveAnswer(answer2);

      await tester.pumpWidget(buildTestWidget());
      expect(find.byType(LegalListRow), findsNWidgets(2));

      // Filter by "cheating"
      await tester.enterText(find.byType(TextField), 'cheating');
      await tester.pump();

      expect(find.byType(LegalListRow), findsOneWidget);
      expect(
        find.text('What is punishment for cheating under BNS Section 318?'),
        findsOneWidget,
      );
      expect(find.text('What is theft under BNS Section 303?'), findsNothing);

      // Filter by unmatched term
      await tester.enterText(find.byType(TextField), 'copyright');
      await tester.pump();

      expect(find.text('No matches found'), findsOneWidget);
      expect(find.text('No saved answers match "copyright".'), findsOneWidget);
    });

    testWidgets(
      'Deleting saved answer displays confirmation dialog and removes from storage',
      (tester) async {
        final answer = SavedAnswer(
          id: 'del_1',
          question: 'Question to delete',
          answer: 'Explanation to delete',
          savedAt: DateTime(2026, 10, 11),
        );
        await storage.saveAnswer(answer);

        await tester.pumpWidget(buildTestWidget());
        expect(find.text('Question to delete'), findsOneWidget);

        // Open overflow menu
        await tester.tap(find.byIcon(Icons.more_vert));
        await tester.pumpAndSettle();

        // Tap Delete menu item
        await tester.tap(find.text('Delete'));
        await tester.pumpAndSettle();

        // Confirmation dialog is shown
        expect(find.text('Delete saved answer?'), findsOneWidget);
        expect(
          find.text(
            'This will remove this saved answer from your device storage.',
          ),
          findsOneWidget,
        );

        // Cancel first
        await tester.tap(find.text('Cancel'));
        await tester.pumpAndSettle();
        expect(storage.getSavedAnswers().length, equals(1));

        // Re-open and confirm deletion
        await tester.tap(find.byIcon(Icons.more_vert));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Delete'));
        await tester.pumpAndSettle();

        await tester.tap(find.widgetWithText(FilledButton, 'Delete'));
        await tester.pumpAndSettle();

        // Removed from storage and UI shows empty state
        expect(storage.getSavedAnswers(), isEmpty);
        expect(find.text('No saved answers'), findsOneWidget);
      },
    );

    testWidgets(
      'Deleting history item displays confirmation dialog and removes from storage',
      (tester) async {
        final item = HistoryItem(
          id: 'hist_1',
          question: 'History question to delete',
          timestamp: DateTime(2026, 10, 11),
          sourceTitles: ['Section 303'],
        );
        await storage.saveHistoryItem(item);

        await tester.pumpWidget(
          buildTestWidget(initialTab: LibraryTab.history),
        );
        expect(find.text('History question to delete'), findsOneWidget);

        // Open overflow menu
        await tester.tap(find.byIcon(Icons.more_vert));
        await tester.pumpAndSettle();

        // Tap Delete
        await tester.tap(find.text('Delete'));
        await tester.pumpAndSettle();

        // Confirm deletion
        expect(find.text('Delete question from history?'), findsOneWidget);
        await tester.tap(find.widgetWithText(FilledButton, 'Delete'));
        await tester.pumpAndSettle();

        expect(storage.getHistory(), isEmpty);
        expect(find.text('No question history'), findsOneWidget);
      },
    );

    // --- Separation tests ---

    test(
      'clearHistory leaves saved answers intact (unit-level separation)',
      () async {
        await storage.saveHistoryItem(
          HistoryItem(
            id: 'h1',
            question: 'History question',
            timestamp: DateTime.now(),
          ),
        );
        await storage.saveAnswer(
          SavedAnswer(
            id: 's1',
            question: 'Saved question',
            answer: 'Saved explanation',
            savedAt: DateTime.now(),
          ),
        );

        // Clear only history
        await storage.clearHistory();

        expect(storage.getHistory(), isEmpty);
        expect(
          storage.getSavedAnswers().length,
          equals(1),
          reason: 'clearHistory must not affect saved answers',
        );
      },
    );

    test(
      'clearSavedAnswers leaves history intact (unit-level separation)',
      () async {
        await storage.saveHistoryItem(
          HistoryItem(
            id: 'h1',
            question: 'History question',
            timestamp: DateTime.now(),
          ),
        );
        await storage.saveAnswer(
          SavedAnswer(
            id: 's1',
            question: 'Saved question',
            answer: 'Saved explanation',
            savedAt: DateTime.now(),
          ),
        );

        // Clear only saved answers
        await storage.clearSavedAnswers();

        expect(storage.getSavedAnswers(), isEmpty);
        expect(
          storage.getHistory().length,
          equals(1),
          reason: 'clearSavedAnswers must not affect history',
        );
      },
    );

    testWidgets('Saved tab InfoBanner discloses OS-backup possibility', (
      tester,
    ) async {
      // Add one saved answer so the banner is rendered (it appears at end of list)
      await storage.saveAnswer(
        SavedAnswer(
          id: 'banner_test',
          question: 'Question for banner test',
          answer: 'Answer for banner test',
          savedAt: DateTime.now(),
        ),
      );

      await tester.pumpWidget(buildTestWidget());

      expect(
        find.textContaining(
          'Saved answers are stored in the app\'s local storage',
        ),
        findsOneWidget,
      );
      expect(
        find.textContaining(
          'standard operating-system backups, such as Android Google Drive Auto Backup',
        ),
        findsOneWidget,
      );
      // Must NOT claim data is excluded from backups
      expect(find.textContaining('excluded from backups'), findsNothing);
    });
  });
}
