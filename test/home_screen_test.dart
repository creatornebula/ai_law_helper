import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ai_law_helper/core/storage/local_storage_service.dart';
import 'package:ai_law_helper/core/theme/app_theme.dart';
import 'package:ai_law_helper/core/widgets/legal_list_row.dart';
import 'package:ai_law_helper/core/widgets/primary_button.dart';
import 'package:ai_law_helper/data/models/history_item.dart';
import 'package:ai_law_helper/data/models/saved_answer.dart';
import 'package:ai_law_helper/features/home/home_screen.dart';

void main() {
  group('HomeScreen Tests', () {
    late String testStoragePath;
    late FileLocalStorageService storage;

    setUp(() async {
      testStoragePath =
          '${Directory.systemTemp.path}/test_home_${DateTime.now().microsecondsSinceEpoch}.json';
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

    Widget buildHomeApp({LocalStorageService? customStorage}) {
      return MaterialApp(
        theme: AppTheme.lightTheme,
        home: HomeScreen(storageService: customStorage ?? storage),
      );
    }

    testWidgets(
      'Home renders app bar, hero with button, Try asking, How it works, and disclaimer',
      (tester) async {
        await tester.pumpWidget(buildHomeApp());

        // App bar with balance icon and wordmark
        expect(find.byIcon(Icons.balance), findsOneWidget);
        expect(find.text('AI Law Helper'), findsOneWidget);

        // Hero panel with heading and button
        expect(
          find.text('Understand the law. Make informed decisions.'),
          findsOneWidget,
        );
        expect(
          find.text(
            'Ask questions about Indian law and explore the legal provisions behind the answers.',
          ),
          findsOneWidget,
        );

        // In Phase C/D, hero has the "Ask a legal question" button
        expect(
          find.widgetWithText(PrimaryButton, 'Ask a legal question'),
          findsOneWidget,
        );

        // "Try asking" section with prompt tiles
        expect(find.text('Try asking'), findsOneWidget);
        expect(
          find.text('What is theft under BNS Section 303?'),
          findsOneWidget,
        );

        // "How it works" section with 3 steps
        expect(find.text('How it works'), findsOneWidget);
        expect(find.text('Ask in plain language'), findsOneWidget);
        expect(find.text('Provisions retrieved & verified'), findsOneWidget);
        expect(find.text('Review answer with sources'), findsOneWidget);

        // When storage is empty, Recent and Saved sections are omitted
        expect(find.text('Recent'), findsNothing);
        expect(find.text('Saved'), findsNothing);

        // Disclaimer banner
        expect(
          find.textContaining(
            'AI Law Helper provides general legal information based on the Bharatiya Nyaya Sanhita (BNS)',
          ),
          findsOneWidget,
        );
      },
    );

    testWidgets(
      'Home renders Recent and Saved sections when storage has data',
      (tester) async {
        await storage.saveHistoryItem(
          HistoryItem(
            id: 'h1',
            question: 'What is mischief under BNS?',
            timestamp: DateTime(2026, 10, 11),
            sourceTitles: ['Section 324'],
          ),
        );

        await storage.saveAnswer(
          SavedAnswer(
            id: 's1',
            question: 'What is cheating under BNS Section 318?',
            answer: 'Cheating is defined under Section 318.',
            savedAt: DateTime(2026, 10, 11),
          ),
        );

        await tester.pumpWidget(buildHomeApp());

        // Recent section present
        expect(find.text('Recent'), findsOneWidget);
        expect(find.text('What is mischief under BNS?'), findsOneWidget);

        // Saved section present
        expect(find.text('Saved'), findsOneWidget);
        expect(
          find.text('What is cheating under BNS Section 318?'),
          findsOneWidget,
        );

        // Verify LegalListRows
        expect(find.byType(LegalListRow), findsNWidgets(2));
      },
    );

    testWidgets('HomeScreen holds without overflow at 2.0x text scaling', (
      tester,
    ) async {
      tester.view.physicalSize = const Size(800, 1600);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.lightTheme,
          home: MediaQuery(
            data: const MediaQueryData(textScaler: TextScaler.linear(2.0)),
            child: HomeScreen(storageService: storage),
          ),
        ),
      );

      expect(tester.takeException(), isNull);
    });

    testWidgets('HomeScreen holds without overflow on narrow 320x640 screen', (
      tester,
    ) async {
      tester.view.physicalSize = const Size(320, 640);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(buildHomeApp());
      expect(tester.takeException(), isNull);
    });
  });
}
