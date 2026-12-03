import 'legal_source.dart';

/// Represents a legal answer saved by the user with its retrieved sources.
class SavedAnswer {
  const SavedAnswer({
    required this.id,
    required this.question,
    required this.answer,
    required this.savedAt,
    this.sources = const [],
  });

  final String id;
  final String question;
  final String answer;
  final DateTime savedAt;
  final List<LegalSource> sources;

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'question': question,
      'answer': answer,
      'savedAt': savedAt.toIso8601String(),
      'sources': sources.map((s) => s.toJson()).toList(),
    };
  }

  factory SavedAnswer.fromJson(Map<String, dynamic> json) {
    final sourcesList = <LegalSource>[];
    if (json['sources'] is List) {
      for (final item in json['sources'] as List) {
        if (item is Map<String, dynamic>) {
          sourcesList.add(LegalSource.fromJson(item));
        }
      }
    }

    return SavedAnswer(
      id: json['id']?.toString() ?? '',
      question: json['question']?.toString() ?? '',
      answer: json['answer']?.toString() ?? '',
      savedAt:
          DateTime.tryParse(json['savedAt']?.toString() ?? '') ??
          DateTime.now(),
      sources: sourcesList,
    );
  }
}
