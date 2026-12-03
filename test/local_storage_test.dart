import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ai_law_helper/core/storage/local_storage_service.dart';
import 'package:ai_law_helper/data/models/history_item.dart';
import 'package:ai_law_helper/data/models/legal_source.dart';
import 'package:ai_law_helper/data/models/saved_answer.dart';

void main() {
  group('FileLocalStorageService Tests', () {
    late String testStoragePath;

    setUp(() {
      testStoragePath =
          '${Directory.systemTemp.path}/test_storage_${DateTime.now().microsecondsSinceEpoch}.json';
    });

    tearDown(() {
      final file = File(testStoragePath);
      if (file.existsSync()) {
        file.deleteSync();
      }
    });

    test(
      'Initializes with empty lists and system theme if file absent',
      () async {
        final storage = FileLocalStorageService(storagePath: testStoragePath);
        await storage.init();

        expect(storage.getHistory(), isEmpty);
        expect(storage.getSavedAnswers(), isEmpty);
        expect(storage.getThemeMode(), equals(ThemeMode.system));
      },
    );

    test('Saves, retrieves, and clears history items', () async {
      final storage = FileLocalStorageService(storagePath: testStoragePath);
      await storage.init();

      final item1 = HistoryItem(
        id: 'h1',
        question: 'What is theft under BNS?',
        timestamp: DateTime(2026, 10, 11, 10, 30),
        sourceTitles: ['Section 303'],
      );
      final item2 = HistoryItem(
        id: 'h2',
        question: 'What is punishment for cheating?',
        timestamp: DateTime(2026, 10, 11, 11, 0),
        sourceTitles: ['Section 318'],
      );

      await storage.saveHistoryItem(item1);
      await storage.saveHistoryItem(item2);

      final history = storage.getHistory();
      expect(history.length, equals(2));
      expect(
        history.first.question,
        equals('What is punishment for cheating?'),
      );

      // Delete item1
      await storage.deleteHistoryItem('h1');
      expect(storage.getHistory().length, equals(1));
      expect(storage.getHistory().first.id, equals('h2'));

      // Clear history
      await storage.clearHistory();
      expect(storage.getHistory(), isEmpty);
    });

    test('Saves, checks, deletes, and clears saved answers', () async {
      final storage = FileLocalStorageService(storagePath: testStoragePath);
      await storage.init();

      final saved = SavedAnswer(
        id: 's1',
        question: 'What is theft under BNS Section 303?',
        answer: 'Theft is defined under Section 303(1).',
        savedAt: DateTime(2026, 10, 11, 12, 0),
        sources: const [
          LegalSource(
            documentId: 'doc_bns_303',
            text: 'Whoever, intending to take dishonestly any movable property...',
            title: 'Section 303. Theft',
            actName: 'Bharatiya Nyaya Sanhita, 2023',
            sectionNumber: '303',
          ),
        ],
      );

      expect(
        storage.isAnswerSaved('What is theft under BNS Section 303?'),
        isFalse,
      );

      await storage.saveAnswer(saved);

      expect(
        storage.isAnswerSaved('What is theft under BNS Section 303?'),
        isTrue,
      );
      expect(storage.getSavedAnswers().length, equals(1));
      expect(
        storage.getSavedAnswers().first.answer,
        contains('Section 303(1)'),
      );

      // Delete saved answer
      await storage.deleteSavedAnswer('s1');
      expect(
        storage.isAnswerSaved('What is theft under BNS Section 303?'),
        isFalse,
      );
      expect(storage.getSavedAnswers(), isEmpty);
    });

    test(
      'Data survives restart (persists across instances from disk file)',
      () async {
        // Instance 1 writes data
        final storage1 = FileLocalStorageService(storagePath: testStoragePath);
        await storage1.init();

        await storage1.saveHistoryItem(
          HistoryItem(
            id: 'h1',
            question: 'Persistent Question',
            timestamp: DateTime.now(),
          ),
        );

        await storage1.saveAnswer(
          SavedAnswer(
            id: 's1',
            question: 'Persistent Answer Question',
            answer: 'Persisted explanation text.',
            savedAt: DateTime.now(),
          ),
        );

        await storage1.saveThemeMode(ThemeMode.dark);

        // Verify file exists on disk
        expect(File(testStoragePath).existsSync(), isTrue);

        // Instance 2 reads data
        final storage2 = FileLocalStorageService(storagePath: testStoragePath);
        await storage2.init();

        expect(storage2.getHistory().length, equals(1));
        expect(
          storage2.getHistory().first.question,
          equals('Persistent Question'),
        );

        expect(storage2.getSavedAnswers().length, equals(1));
        expect(
          storage2.getSavedAnswers().first.answer,
          equals('Persisted explanation text.'),
        );

        expect(storage2.getThemeMode(), equals(ThemeMode.dark));
      },
    );

    test('True deletion physically removes data from disk file', () async {
      final storage = FileLocalStorageService(storagePath: testStoragePath);
      await storage.init();

      await storage.saveHistoryItem(
        HistoryItem(
          id: 'h1',
          question: 'To be deleted from disk',
          timestamp: DateTime.now(),
        ),
      );

      // Verify disk contains question
      String diskContent = File(testStoragePath).readAsStringSync();
      expect(diskContent, contains('To be deleted from disk'));

      // Delete item
      await storage.deleteHistoryItem('h1');

      // Verify disk NO LONGER contains question
      diskContent = File(testStoragePath).readAsStringSync();
      expect(diskContent, isNot(contains('To be deleted from disk')));
    });

    test('ThemeMode changes update state and persist to disk', () async {
      final storage = FileLocalStorageService(storagePath: testStoragePath);
      await storage.init();

      await storage.saveThemeMode(ThemeMode.light);
      expect(storage.getThemeMode(), equals(ThemeMode.light));

      await storage.saveThemeMode(ThemeMode.dark);
      expect(storage.getThemeMode(), equals(ThemeMode.dark));
    });

    test(
      'clearHistory removes history but leaves saved answers intact',
      () async {
        final storage = FileLocalStorageService(storagePath: testStoragePath);
        await storage.init();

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

        await storage.clearHistory();

        expect(storage.getHistory(), isEmpty);
        expect(
          storage.getSavedAnswers().length,
          equals(1),
          reason: 'clearHistory must not touch saved answers',
        );

        // Verify separation also persists to disk
        final storage2 = FileLocalStorageService(storagePath: testStoragePath);
        await storage2.init();
        expect(storage2.getHistory(), isEmpty);
        expect(storage2.getSavedAnswers().length, equals(1));
      },
    );

    test(
      'clearSavedAnswers removes saved answers but leaves history intact',
      () async {
        final storage = FileLocalStorageService(storagePath: testStoragePath);
        await storage.init();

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

        await storage.clearSavedAnswers();

        expect(storage.getSavedAnswers(), isEmpty);
        expect(
          storage.getHistory().length,
          equals(1),
          reason: 'clearSavedAnswers must not touch history',
        );

        // Verify separation also persists to disk
        final storage2 = FileLocalStorageService(storagePath: testStoragePath);
        await storage2.init();
        expect(storage2.getSavedAnswers(), isEmpty);
        expect(storage2.getHistory().length, equals(1));
      },
    );

    test('Write failure sets lastWriteError and rethrows so callers can observe it', () async {
      // Use a path inside a non-existent deeply-nested directory so the write
      // fails due to a missing parent directory.
      final badPath =
          '${Directory.systemTemp.path}/nonexistent_dir_${DateTime.now().microsecondsSinceEpoch}/sub/storage.json';
      final storage = FileLocalStorageService(storagePath: badPath);
      await storage.init(); // init reads — file absent so succeeds silently

      // Attempt to write should throw because the parent directories don't exist
      bool didThrow = false;
      try {
        await storage.saveHistoryItem(
          HistoryItem(
            id: 'fail',
            question: 'Will fail',
            timestamp: DateTime.now(),
          ),
        );
      } catch (_) {
        didThrow = true;
      }

      expect(
        didThrow,
        isTrue,
        reason: '_persistToDisk must rethrow on failure',
      );
      expect(
        storage.lastWriteError,
        isNotNull,
        reason: 'lastWriteError must be set when a write fails',
      );
    });
  });
}
