import 'legal_source.dart';
import 'retrieval_metadata.dart';

/// Response payload received from POST /api/legal/question.
class LegalQuestionResponse {
  const LegalQuestionResponse({
    required this.success,
    required this.answer,
    this.sources = const [],
    this.retrieval = const RetrievalMetadata(),
    this.model,
    this.diagnostics,
  });

  final bool success;
  final String answer;
  final List<LegalSource> sources;
  final RetrievalMetadata retrieval;
  final String? model;
  final Map<String, dynamic>? diagnostics;

  /// Whether this response is a fallback (e.g. low confidence, no verified sources, unsupported area).
  bool get isFallback => retrieval.isFallback || sources.isEmpty;

  /// Whether any verified legal sources were retrieved and returned.
  bool get hasSources => sources.isNotEmpty;

  factory LegalQuestionResponse.fromJson(Map<String, dynamic> json) {
    final success = json['success'] == true;
    final answer = json['answer']?.toString().trim() ?? '';

    final sourcesList = <LegalSource>[];
    if (json['sources'] is List) {
      for (final item in json['sources'] as List) {
        if (item is Map<String, dynamic>) {
          sourcesList.add(LegalSource.fromJson(item));
        }
      }
    }

    final retrieval = json['retrieval'] is Map<String, dynamic>
        ? RetrievalMetadata.fromJson(json['retrieval'] as Map<String, dynamic>)
        : const RetrievalMetadata();

    final diagnostics = json['diagnostics'] is Map<String, dynamic>
        ? (json['diagnostics'] as Map<String, dynamic>)
        : null;

    return LegalQuestionResponse(
      success: success,
      answer: answer,
      sources: sourcesList,
      retrieval: retrieval,
      model: json['model']?.toString(),
      diagnostics: diagnostics,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'success': success,
      'answer': answer,
      'sources': sources.map((s) => s.toJson()).toList(),
      'retrieval': retrieval.toJson(),
      'model': model,
      if (diagnostics != null) 'diagnostics': diagnostics,
    };
  }
}
