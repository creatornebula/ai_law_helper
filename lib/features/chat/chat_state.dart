import '../../data/models/legal_question_response.dart';
import '../../data/models/legal_source.dart';

enum ChatMessageType { user, assistant, loading, error }

/// Represents a single message bubble or state entry in the Ask AI conversation view.
class ChatMessage {
  const ChatMessage({
    required this.id,
    required this.type,
    this.userText,
    this.question,
    this.response,
    this.errorMessage,
    this.failedQuestion,
    this.timestamp,
  });

  final String id;
  final ChatMessageType type;
  final String? userText;
  final String? question;
  final LegalQuestionResponse? response;
  final String? errorMessage;
  final String? failedQuestion;
  final DateTime? timestamp;

  bool get isUser => type == ChatMessageType.user;
  bool get isAssistant => type == ChatMessageType.assistant;
  bool get isLoading => type == ChatMessageType.loading;
  bool get isError => type == ChatMessageType.error;

  String get answerText => response?.answer ?? '';
  List<LegalSource> get sources => response?.sources ?? const [];
  bool get isFallback => response?.isFallback ?? false;

  /// Combined citation string of all returned sources for clipboard copying.
  String get allCitationsText {
    if (sources.isEmpty) return '';
    return sources.map((s) => s.citationText).join('\n\n');
  }

  factory ChatMessage.user({required String id, required String text}) {
    return ChatMessage(
      id: id,
      type: ChatMessageType.user,
      userText: text,
      timestamp: DateTime.now(),
    );
  }

  factory ChatMessage.assistant({
    required String id,
    required LegalQuestionResponse response,
    String? question,
  }) {
    return ChatMessage(
      id: id,
      type: ChatMessageType.assistant,
      response: response,
      question: question,
      timestamp: DateTime.now(),
    );
  }

  factory ChatMessage.loading({required String id}) {
    return ChatMessage(id: id, type: ChatMessageType.loading);
  }

  factory ChatMessage.error({
    required String id,
    required String message,
    required String failedQuestion,
  }) {
    return ChatMessage(
      id: id,
      type: ChatMessageType.error,
      errorMessage: message,
      failedQuestion: failedQuestion,
      timestamp: DateTime.now(),
    );
  }
}
