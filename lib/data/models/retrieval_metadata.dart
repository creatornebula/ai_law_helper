/// Metadata describing the retrieval stage execution.
class RetrievalMetadata {
  const RetrievalMetadata({
    this.retrievedCount = 0,
    this.verifiedCount = 0,
    this.confidence = 0.0,
    this.fallbackReason,
  });

  final int retrievedCount;
  final int verifiedCount;
  final double confidence;
  final String? fallbackReason;

  bool get isFallback => fallbackReason != null;

  factory RetrievalMetadata.fromJson(Map<String, dynamic>? json) {
    if (json == null) {
      return const RetrievalMetadata();
    }

    int parseInt(dynamic val) {
      if (val is num) return val.toInt();
      return int.tryParse(val?.toString() ?? '') ?? 0;
    }

    double parseDouble(dynamic val) {
      if (val is num) return val.toDouble();
      return double.tryParse(val?.toString() ?? '') ?? 0.0;
    }

    return RetrievalMetadata(
      retrievedCount: parseInt(json['retrievedCount']),
      verifiedCount: parseInt(json['verifiedCount']),
      confidence: parseDouble(json['confidence']),
      fallbackReason: json['fallbackReason']?.toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'retrievedCount': retrievedCount,
      'verifiedCount': verifiedCount,
      'confidence': confidence,
      'fallbackReason': fallbackReason,
    };
  }
}
