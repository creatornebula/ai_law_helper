/// Represents a legal source provision retrieved from the backend RAG pipeline.
class LegalSource {
  const LegalSource({
    required this.documentId,
    required this.text,
    this.sourceType,
    this.authorityLevel,
    this.actName,
    this.chapterNumber,
    this.chapterTitle,
    this.sectionNumber,
    this.subsection,
    this.title,
    this.relatedSections = const [],
    this.jurisdiction = 'India',
    this.language = 'en',
    this.sourceAuthority,
    this.sourceUrl,
    this.effectiveFrom,
    this.effectiveTo,
    this.version,
    this.verificationStatus = 'verified',
    this.rawSemanticScore,
    this.semanticScore,
    this.rawKeywordScore,
    this.keywordScore,
    this.rrfScore,
    this.hybridScore,
    this.retrievalSource,
    this.expandedFrom,
  });

  final String documentId;
  final String text;
  final String? sourceType;
  final String? authorityLevel;
  final String? actName;
  final String? chapterNumber;
  final String? chapterTitle;
  final String? sectionNumber;
  final String? subsection;
  final String? title;
  final List<dynamic> relatedSections;
  final String jurisdiction;
  final String language;
  final String? sourceAuthority;
  final String? sourceUrl;
  final String? effectiveFrom;
  final String? effectiveTo;
  final String? version;
  final String verificationStatus;
  final double? rawSemanticScore;
  final double? semanticScore;
  final double? rawKeywordScore;
  final double? keywordScore;
  final double? rrfScore;
  final double? hybridScore;
  final String? retrievalSource;
  final String? expandedFrom;

  /// User-facing card title (wraps up to 3 lines).
  String get displayTitle {
    if (title != null && title!.trim().isNotEmpty) {
      return title!.trim();
    }
    if (sectionNumber != null && sectionNumber!.trim().isNotEmpty) {
      if (subsection != null && subsection!.trim().isNotEmpty) {
        return 'Section $sectionNumber($subsection)';
      }
      return 'Section $sectionNumber';
    }
    return documentId;
  }

  /// User-facing subtitle showing act name and section number.
  String get displaySubtitle {
    final parts = <String>[];
    if (actName != null && actName!.trim().isNotEmpty) {
      parts.add(actName!.trim());
    }
    if (sectionNumber != null && sectionNumber!.trim().isNotEmpty) {
      if (subsection != null && subsection!.trim().isNotEmpty) {
        parts.add('Section $sectionNumber($subsection)');
      } else {
        parts.add('Section $sectionNumber');
      }
    }
    return parts.join(' · ');
  }

  /// Formatted citation string for copying.
  String get citationText {
    final parts = <String>[];
    if (sectionNumber != null && sectionNumber!.trim().isNotEmpty) {
      if (subsection != null && subsection!.trim().isNotEmpty) {
        parts.add('Section $sectionNumber($subsection)');
      } else {
        parts.add('Section $sectionNumber');
      }
    }
    if (title != null && title!.trim().isNotEmpty) {
      parts.add('("$title")');
    }
    if (actName != null && actName!.trim().isNotEmpty) {
      parts.add(actName!.trim());
    }
    if (sourceAuthority != null && sourceAuthority!.trim().isNotEmpty) {
      parts.add('[Source: $sourceAuthority]');
    }
    if (sourceUrl != null && sourceUrl!.trim().isNotEmpty) {
      parts.add(sourceUrl!.trim());
    }
    return parts.join(', ');
  }

  /// Whether a valid HTTP/HTTPS URL exists.
  bool get hasValidUrl {
    if (sourceUrl == null) return false;
    final uri = Uri.tryParse(sourceUrl!);
    return uri != null && (uri.scheme == 'http' || uri.scheme == 'https');
  }

  factory LegalSource.fromJson(Map<String, dynamic> json) {
    double? parseDouble(dynamic value) {
      if (value == null) return null;
      if (value is num) return value.toDouble();
      return double.tryParse(value.toString());
    }

    return LegalSource(
      documentId: json['documentId']?.toString() ?? '',
      text: json['text']?.toString() ?? '',
      sourceType: json['sourceType']?.toString(),
      authorityLevel: json['authorityLevel']?.toString(),
      actName: json['actName']?.toString(),
      chapterNumber: json['chapterNumber']?.toString(),
      chapterTitle: json['chapterTitle']?.toString(),
      sectionNumber: json['sectionNumber']?.toString(),
      subsection: json['subsection']?.toString(),
      title: json['title']?.toString(),
      relatedSections: json['relatedSections'] is List
          ? (json['relatedSections'] as List)
          : const [],
      jurisdiction: json['jurisdiction']?.toString() ?? 'India',
      language: json['language']?.toString() ?? 'en',
      sourceAuthority: json['sourceAuthority']?.toString(),
      sourceUrl: json['sourceUrl']?.toString(),
      effectiveFrom: json['effectiveFrom']?.toString(),
      effectiveTo: json['effectiveTo']?.toString(),
      version: json['version']?.toString(),
      verificationStatus: json['verificationStatus']?.toString() ?? 'verified',
      rawSemanticScore: parseDouble(json['rawSemanticScore']),
      semanticScore: parseDouble(json['semanticScore']),
      rawKeywordScore: parseDouble(json['rawKeywordScore']),
      keywordScore: parseDouble(json['keywordScore']),
      rrfScore: parseDouble(json['rrfScore']),
      hybridScore: parseDouble(json['hybridScore']),
      retrievalSource: json['retrievalSource']?.toString(),
      expandedFrom: json['expandedFrom']?.toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'documentId': documentId,
      'text': text,
      'sourceType': sourceType,
      'authorityLevel': authorityLevel,
      'actName': actName,
      'chapterNumber': chapterNumber,
      'chapterTitle': chapterTitle,
      'sectionNumber': sectionNumber,
      'subsection': subsection,
      'title': title,
      'relatedSections': relatedSections,
      'jurisdiction': jurisdiction,
      'language': language,
      'sourceAuthority': sourceAuthority,
      'sourceUrl': sourceUrl,
      'effectiveFrom': effectiveFrom,
      'effectiveTo': effectiveTo,
      'version': version,
      'verificationStatus': verificationStatus,
      'rawSemanticScore': rawSemanticScore,
      'semanticScore': semanticScore,
      'rawKeywordScore': rawKeywordScore,
      'keywordScore': keywordScore,
      'rrfScore': rrfScore,
      'hybridScore': hybridScore,
      'retrievalSource': retrievalSource,
      'expandedFrom': expandedFrom,
    };
  }
}
