import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';

import '../../data/models/history_item.dart';
import '../../data/models/saved_answer.dart';

/// Contract for local storage operations.
abstract class LocalStorageService extends ChangeNotifier {
  Future<void> init();

  List<HistoryItem> getHistory();
  Future<void> saveHistoryItem(HistoryItem item);
  Future<void> deleteHistoryItem(String id);
  Future<void> clearHistory();

  List<SavedAnswer> getSavedAnswers();
  Future<void> saveAnswer(SavedAnswer answer);
  Future<void> deleteSavedAnswer(String id);
  Future<void> clearSavedAnswers();
  bool isAnswerSaved(String question);

  ThemeMode getThemeMode();
  Future<void> saveThemeMode(ThemeMode mode);

  /// The last write error, if the most recent [_persistToDisk] call failed.
  /// Listeners are notified when this changes so the UI can display a warning.
  Object? get lastWriteError;
}

/// Concrete implementation of [LocalStorageService] using built-in file I/O.
///
/// ## Platform support
/// This implementation uses `dart:io` for file access and is therefore
/// **NOT compatible with Flutter Web**. Web builds will fail to compile
/// this file because `dart:io` is unavailable on the web platform.
/// To support web, create a separate implementation backed by, for example,
/// `window.localStorage` or `IndexedDB`, and swap it in via dependency
/// injection in `main.dart`.
///
/// ## Storage path
/// When no [storagePath] is provided (production use), this implementation
/// resolves the file path using [getApplicationDocumentsDirectory()] from
/// the `path_provider` package. This is the correct platform-specific
/// documents directory on Android, iOS, macOS, Linux, and Windows, and
/// is writable by the application without any additional permissions.
///
/// Tests may inject an explicit [storagePath] (e.g. a [Directory.systemTemp]
/// path) to avoid touching the production documents directory.
///
/// ## Disk-write failures
/// [_persistToDisk] no longer silently swallows exceptions. Any write
/// failure is:
/// 1. Stored in [lastWriteError] (listeners are notified).
/// 2. Re-thrown to the calling mutation (e.g. [saveHistoryItem]), which
///    propagates the error to the caller so the UI layer can inform the user
///    that the current session's data may not survive a restart.
///
/// ## Android Auto Backup
/// Android's Google Drive Auto Backup is NOT disabled by this application.
/// The app does NOT add `android:allowBackup="false"` to AndroidManifest.xml.
/// As a result, standard Android backup behaviour applies: depending on the
/// user's device and Google account settings, the local storage file written
/// by this class may be included in Google Drive Auto Backup. Users are
/// informed of this in the Settings screen privacy notice.
class FileLocalStorageService extends LocalStorageService {
  /// Creates a [FileLocalStorageService].
  ///
  /// [storagePath] — if provided, this exact path is used as the backing
  /// file. Intended for tests only. In production, omit this parameter;
  /// the service will resolve the path from [getApplicationDocumentsDirectory]
  /// during [init()].
  FileLocalStorageService({String? storagePath}) : _explicitPath = storagePath;

  /// Explicit path provided by the caller (tests). Null in production.
  final String? _explicitPath;

  /// Resolved file path, set during [init()].
  String? _resolvedPath;

  final List<HistoryItem> _history = [];
  final List<SavedAnswer> _savedAnswers = [];
  ThemeMode _themeMode = ThemeMode.system;
  bool _initialized = false;

  Object? _lastWriteError;

  @override
  Object? get lastWriteError => _lastWriteError;

  static FileLocalStorageService? _instance;

  /// Returns the global singleton instance, for use outside tests.
  ///
  /// You must call [init()] on this instance before reading any data.
  /// [init()] is idempotent: subsequent calls are no-ops.
  static FileLocalStorageService get instance {
    _instance ??= FileLocalStorageService();
    return _instance!;
  }

  File get _file {
    final path = _resolvedPath;
    assert(
      path != null,
      'FileLocalStorageService.init() must be awaited before using storage.',
    );
    return File(path!);
  }

  // ---------------------------------------------------------------------------
  // Initialisation
  // ---------------------------------------------------------------------------

  @override
  Future<void> init() async {
    if (_initialized) return;

    // Resolve the backing file path.
    if (_explicitPath != null) {
      // Test-injected path — use as-is.
      _resolvedPath = _explicitPath;
    } else {
      // Production path — ask path_provider for the platform documents dir.
      // On Android this is /data/user/0/<package>/files (always writable).
      // On iOS this is <app>/Documents.
      // On macOS/Linux/Windows this is the user's Documents folder.
      final dir = await getApplicationDocumentsDirectory();
      _resolvedPath = '${dir.path}/ai_law_helper_storage.json';
    }

    try {
      if (_file.existsSync()) {
        final content = _file.readAsStringSync();
        if (content.trim().isNotEmpty) {
          final Map<String, dynamic> data = jsonDecode(content);

          if (data['history'] is List) {
            _history.clear();
            for (final item in data['history'] as List) {
              if (item is Map<String, dynamic>) {
                _history.add(HistoryItem.fromJson(item));
              }
            }
          }

          if (data['saved'] is List) {
            _savedAnswers.clear();
            for (final item in data['saved'] as List) {
              if (item is Map<String, dynamic>) {
                _savedAnswers.add(SavedAnswer.fromJson(item));
              }
            }
          }

          final themeStr = data['themeMode']?.toString();
          if (themeStr == 'light') {
            _themeMode = ThemeMode.light;
          } else if (themeStr == 'dark') {
            _themeMode = ThemeMode.dark;
          } else {
            _themeMode = ThemeMode.system;
          }
        }
      }
    } catch (_) {
      // Gracefully recover if file is unreadable or malformed.
      // In-memory state remains at defaults (empty lists, system theme).
    } finally {
      _initialized = true;
      notifyListeners();
    }
  }

  // ---------------------------------------------------------------------------
  // Persistence
  // ---------------------------------------------------------------------------

  /// Serialises the current in-memory state to disk.
  ///
  /// **Failures are NOT silently discarded.** If the write fails:
  /// - [lastWriteError] is set to the caught exception.
  /// - Listeners are notified so the UI can warn the user.
  /// - The exception is re-thrown so the calling mutation propagates it.
  ///
  /// On success, [lastWriteError] is cleared (set to null) and listeners
  /// are NOT notified again (the mutation itself calls [notifyListeners]).
  Future<void> _persistToDisk() async {
    final data = {
      'history': _history.map((h) => h.toJson()).toList(),
      'saved': _savedAnswers.map((s) => s.toJson()).toList(),
      'themeMode': _themeMode.name,
    };
    try {
      _file.writeAsStringSync(jsonEncode(data), flush: true);
      if (_lastWriteError != null) {
        _lastWriteError = null;
        // Do NOT call notifyListeners here — the calling mutation already will.
      }
    } catch (e) {
      _lastWriteError = e;
      notifyListeners(); // Allow UI to observe the failure immediately.
      rethrow; // Propagate so callers can surface the error to the user.
    }
  }

  // ---------------------------------------------------------------------------
  // History Operations
  // ---------------------------------------------------------------------------

  @override
  List<HistoryItem> getHistory() => List.unmodifiable(_history);

  @override
  Future<void> saveHistoryItem(HistoryItem item) async {
    // Avoid exact duplicate consecutive question entries.
    _history.removeWhere(
      (h) =>
          h.question.trim().toLowerCase() == item.question.trim().toLowerCase(),
    );
    _history.insert(0, item);
    // Keep up to 50 recent items.
    if (_history.length > 50) {
      _history.removeRange(50, _history.length);
    }
    await _persistToDisk(); // May throw on write failure.
    notifyListeners();
  }

  @override
  Future<void> deleteHistoryItem(String id) async {
    _history.removeWhere((h) => h.id == id);
    await _persistToDisk();
    notifyListeners();
  }

  @override
  Future<void> clearHistory() async {
    _history.clear();
    await _persistToDisk();
    notifyListeners();
  }

  // ---------------------------------------------------------------------------
  // Saved Answer Operations
  // ---------------------------------------------------------------------------

  @override
  List<SavedAnswer> getSavedAnswers() => List.unmodifiable(_savedAnswers);

  @override
  bool isAnswerSaved(String question) {
    return _savedAnswers.any(
      (s) => s.question.trim().toLowerCase() == question.trim().toLowerCase(),
    );
  }

  @override
  Future<void> saveAnswer(SavedAnswer answer) async {
    _savedAnswers.removeWhere(
      (s) =>
          s.id == answer.id ||
          s.question.trim().toLowerCase() ==
              answer.question.trim().toLowerCase(),
    );
    _savedAnswers.insert(0, answer);
    await _persistToDisk();
    notifyListeners();
  }

  @override
  Future<void> deleteSavedAnswer(String id) async {
    _savedAnswers.removeWhere((s) => s.id == id);
    await _persistToDisk();
    notifyListeners();
  }

  @override
  Future<void> clearSavedAnswers() async {
    _savedAnswers.clear();
    await _persistToDisk();
    notifyListeners();
  }

  // ---------------------------------------------------------------------------
  // Theme Mode Operations
  // ---------------------------------------------------------------------------

  @override
  ThemeMode getThemeMode() => _themeMode;

  @override
  Future<void> saveThemeMode(ThemeMode mode) async {
    if (_themeMode == mode) return;
    _themeMode = mode;
    await _persistToDisk();
    notifyListeners();
  }
}
