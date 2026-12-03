/// Represents a legal question previously asked by the user.
class HistoryItem {
  const HistoryItem({
    required this.id,
    required this.question,
    required this.timestamp,
    this.sourceTitles = const [],
  });

  final String id;
  final String question;
  final DateTime timestamp;
  final List<String> sourceTitles;

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'question': question,
      'timestamp': timestamp.toIso8601String(),
      'sourceTitles': sourceTitles,
    };
  }

  factory HistoryItem.fromJson(Map<String, dynamic> json) {
    return HistoryItem(
      id: json['id']?.toString() ?? '',
      question: json['question']?.toString() ?? '',
      timestamp:
          DateTime.tryParse(json['timestamp']?.toString() ?? '') ??
          DateTime.now(),
      sourceTitles: json['sourceTitles'] is List
          ? (json['sourceTitles'] as List).map((e) => e.toString()).toList()
          : const [],
    );
  }
}
