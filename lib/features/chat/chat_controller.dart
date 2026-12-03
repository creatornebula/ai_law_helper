import 'dart:math';

import 'package:flutter/material.dart';

import '../../core/network/api_exception.dart';
import '../../core/storage/local_storage_service.dart';
import '../../data/models/history_item.dart';
import '../../data/models/legal_source.dart';
import '../../data/models/saved_answer.dart';
import '../../data/repositories/legal_question_repository.dart';
import 'chat_state.dart';

/// Controller managing the Ask AI conversation state using ChangeNotifier.
class ChatController extends ChangeNotifier {
  ChatController({
    LegalQuestionRepository? repository,
    LocalStorageService? storageService,
  }) : _repository = repository ?? LegalQuestionRepositoryImpl(),
       _storage = storageService ?? FileLocalStorageService.instance;

  final LegalQuestionRepository _repository;
  final LocalStorageService _storage;

  final List<ChatMessage> _messages = [];
  bool _isLoading = false;
  String? _lastFailedQuestion;

  List<ChatMessage> get messages => List.unmodifiable(_messages);
  bool get isLoading => _isLoading;
  bool get hasMessages => _messages.isNotEmpty;
  String? get lastFailedQuestion => _lastFailedQuestion;

  String _generateId() =>
      '${DateTime.now().millisecondsSinceEpoch}_${Random().nextInt(99999)}';

  /// Submits a legal question to the backend.
  ///
  /// Returns null on success, or the user-facing error message on failure
  /// (in which case the question text can be restored in the composer).
  Future<String?> submitQuestion(String question) async {
    final trimmed = question.trim();
    if (trimmed.isEmpty || _isLoading) {
      return null;
    }

    _isLoading = true;
    _lastFailedQuestion = null;

    final questionId = _generateId();
    final loadingId = _generateId();

    // 1. Add user bubble
    _messages.add(ChatMessage.user(id: questionId, text: trimmed));

    // 2. Add loading placeholder below user bubble
    _messages.add(ChatMessage.loading(id: loadingId));
    notifyListeners();

    try {
      final response = await _repository.askQuestion(trimmed);

      // 3. Replace loading panel with assistant response
      _messages.removeWhere((m) => m.id == loadingId);
      _messages.add(
        ChatMessage.assistant(
          id: _generateId(),
          response: response,
          question: trimmed,
        ),
      );
      _isLoading = false;
      notifyListeners();

      // Save question to device history
      final sourceTitles = response.sources
          .map((s) => s.title)
          .whereType<String>()
          .where((t) => t.trim().isNotEmpty)
          .toList();
      await _storage.saveHistoryItem(
        HistoryItem(
          id: _generateId(),
          question: trimmed,
          timestamp: DateTime.now(),
          sourceTitles: sourceTitles,
        ),
      );

      return null;
    } on ApiException catch (e) {
      _handleFailure(loadingId, trimmed, e.userMessage);
      return e.userMessage;
    } catch (e) {
      const fallbackMsg =
          'Unable to process your question. Please ensure the backend is running.';
      _handleFailure(loadingId, trimmed, fallbackMsg);
      return fallbackMsg;
    }
  }

  void _handleFailure(String loadingId, String question, String errorMessage) {
    _messages.removeWhere((m) => m.id == loadingId);
    _lastFailedQuestion = question;
    _messages.add(
      ChatMessage.error(
        id: _generateId(),
        message: errorMessage,
        failedQuestion: question,
      ),
    );
    _isLoading = false;
    notifyListeners();
  }

  /// Checks whether an answer to the given question is saved.
  bool isAnswerSaved(String question) {
    return _storage.isAnswerSaved(question);
  }

  /// Saves or removes an answer from saved storage.
  Future<bool> toggleSaveAnswer({
    required String question,
    required String answer,
    required List<LegalSource> sources,
  }) async {
    final currentlySaved = _storage.isAnswerSaved(question);
    if (currentlySaved) {
      final existing = _storage
          .getSavedAnswers()
          .where(
            (s) =>
                s.question.trim().toLowerCase() ==
                question.trim().toLowerCase(),
          )
          .firstOrNull;
      if (existing != null) {
        await _storage.deleteSavedAnswer(existing.id);
      }
      notifyListeners();
      return false;
    } else {
      await _storage.saveAnswer(
        SavedAnswer(
          id: _generateId(),
          question: question,
          answer: answer,
          savedAt: DateTime.now(),
          sources: sources,
        ),
      );
      notifyListeners();
      return true;
    }
  }

  /// Clears all messages for a new conversation.
  void clearConversation() {
    _messages.clear();
    _isLoading = false;
    _lastFailedQuestion = null;
    notifyListeners();
  }
}
