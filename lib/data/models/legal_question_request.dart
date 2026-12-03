/// Request payload sent to POST /api/legal/question.
class LegalQuestionRequest {
  const LegalQuestionRequest({required this.question});

  final String question;

  Map<String, dynamic> toJson() {
    return {'question': question.trim()};
  }
}
