import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ai_law_helper/core/network/api_client.dart';
import 'package:ai_law_helper/core/storage/local_storage_service.dart';
import 'package:ai_law_helper/core/theme/app_theme.dart';
import 'package:ai_law_helper/data/models/history_item.dart';
import 'package:ai_law_helper/data/models/saved_answer.dart';
import 'package:ai_law_helper/features/settings/settings_screen.dart';

void main() {
  group('SettingsScreen Widget Tests', () {
    late String testStoragePath;
    late FileLocalStorageService storage;

    setUp(() async {
      testStoragePath =
          '${Directory.systemTemp.path}/test_settings_${DateTime.now().microsecondsSinceEpoch}.json';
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

    Widget buildTestWidget({ApiClient? apiClient}) {
      return MaterialApp(
        theme: AppTheme.lightTheme,
        home: SettingsScreen(storageService: storage, apiClient: apiClient),
      );
    }

    testWidgets('Renders all 5 sections with truth-in-data text', (
      tester,
    ) async {
      await tester.pumpWidget(buildTestWidget());

      // 1. Appearance
      expect(find.text('APPEARANCE'), findsOneWidget);
      expect(find.text('System'), findsOneWidget);
      expect(find.text('Light'), findsOneWidget);
      expect(find.text('Dark'), findsOneWidget);

      // 2. Data and Privacy
      expect(find.text('DATA AND PRIVACY'), findsOneWidget);
      expect(
        find.textContaining(
          'Your conversation history and saved answers are stored in the app\'s local storage.',
        ),
        findsOneWidget,
      );
      expect(find.text('Clear history'), findsOneWidget);
      expect(find.text('Clear saved answers'), findsOneWidget);

      // 3. Connection Status
      expect(find.text('CONNECTION STATUS'), findsOneWidget);
      expect(find.text('Backend Server'), findsOneWidget);
      expect(find.text('Configured URL'), findsOneWidget);

      // 4. About
      expect(find.text('ABOUT'), findsOneWidget);
      expect(find.text('AI Law Helper'), findsOneWidget);
      expect(find.text('1.0.0 (BNS Edition)'), findsOneWidget);
      expect(find.text('Bharatiya Nyaya Sanhita, 2023'), findsOneWidget);

      // 5. Disclaimer
      expect(find.text('DISCLAIMER'), findsOneWidget);
      expect(
        find.textContaining(
          'AI-generated legal explanations may be incomplete or inaccurate',
        ),
        findsOneWidget,
      );
    });

    testWidgets(
      'Privacy notice discloses Android Auto Backup and does not claim exclusion',
      (tester) async {
        await tester.pumpWidget(buildTestWidget());

        // Must mention OS-level backups
        expect(
          find.textContaining('Android Google Drive Auto Backup'),
          findsOneWidget,
        );
        // Must NOT claim the app prevents backups
        expect(find.textContaining('excluded from backups'), findsNothing);
        expect(find.textContaining('allowBackup'), findsNothing);
      },
    );

    testWidgets('Toggling theme mode persists to local storage', (
      tester,
    ) async {
      await tester.pumpWidget(buildTestWidget());
      expect(storage.getThemeMode(), equals(ThemeMode.system));

      // Tap Dark theme segment
      await tester.tap(find.text('Dark'));
      await tester.pumpAndSettle();
      expect(storage.getThemeMode(), equals(ThemeMode.dark));

      // Tap Light theme segment
      await tester.tap(find.text('Light'));
      await tester.pumpAndSettle();
      expect(storage.getThemeMode(), equals(ThemeMode.light));
    });

    testWidgets(
      'Clear history triggers confirmation dialog and empties storage',
      (tester) async {
        await storage.saveHistoryItem(
          HistoryItem(
            id: 'h1',
            question: 'Past question to clear',
            timestamp: DateTime.now(),
          ),
        );
        expect(storage.getHistory().length, equals(1));

        await tester.pumpWidget(buildTestWidget());

        // Tap Clear history row
        await tester.tap(find.text('Clear history'));
        await tester.pumpAndSettle();

        // Dialog is shown
        expect(find.text('Clear question history?'), findsOneWidget);
        expect(
          find.text(
            'This will permanently remove all past questions from this device.',
          ),
          findsOneWidget,
        );

        // Cancel first
        await tester.tap(find.text('Cancel'));
        await tester.pumpAndSettle();
        expect(storage.getHistory().length, equals(1));

        // Tap Clear history again and confirm
        await tester.tap(find.text('Clear history'));
        await tester.pumpAndSettle();

        await tester.tap(find.widgetWithText(FilledButton, 'Clear history'));
        await tester.pumpAndSettle();

        // Storage cleared
        expect(storage.getHistory(), isEmpty);
        expect(find.text('History cleared'), findsOneWidget);
      },
    );

    testWidgets(
      'Clear saved answers triggers confirmation dialog and empties storage',
      (tester) async {
        await storage.saveAnswer(
          SavedAnswer(
            id: 's1',
            question: 'Saved answer to clear',
            answer: 'Explanation to clear',
            savedAt: DateTime.now(),
          ),
        );
        expect(storage.getSavedAnswers().length, equals(1));

        await tester.pumpWidget(buildTestWidget());

        // Tap Clear saved answers row
        await tester.tap(find.text('Clear saved answers'));
        await tester.pumpAndSettle();

        // Dialog is shown
        expect(find.text('Clear saved answers?'), findsOneWidget);
        expect(
          find.text(
            'This will permanently remove all saved legal answers from this device.',
          ),
          findsOneWidget,
        );

        // Confirm deletion
        await tester.tap(
          find.widgetWithText(FilledButton, 'Clear saved answers'),
        );
        await tester.pumpAndSettle();

        // Storage cleared
        expect(storage.getSavedAnswers(), isEmpty);
        expect(find.text('Saved answers cleared'), findsOneWidget);
      },
    );

    testWidgets(
      'Connection check displays Connected badge when backend /health is healthy',
      (tester) async {
        final apiClient = ApiClient(customHealthHandler: () async => true);

        await tester.pumpWidget(buildTestWidget(apiClient: apiClient));
        await tester.pumpAndSettle();

        expect(find.text('Connected'), findsOneWidget);
      },
    );

    testWidgets('Connection check displays Offline badge when backend fails', (
      tester,
    ) async {
      final apiClient = ApiClient(customHealthHandler: () async => false);

      await tester.pumpWidget(buildTestWidget(apiClient: apiClient));
      await tester.pumpAndSettle();

      expect(find.text('Offline'), findsOneWidget);
    });
  });
}
