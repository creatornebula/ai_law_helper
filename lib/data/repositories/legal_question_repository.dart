import '../../core/config/api_config.dart';
import '../../core/network/api_client.dart';
import '../../core/network/api_exception.dart';
import '../models/legal_question_request.dart';
import '../models/legal_question_response.dart';

/// Abstract contract for querying Indian legal provisions and plain explanations.
abstract class LegalQuestionRepository {
  Future<LegalQuestionResponse> askQuestion(String question);
}

/// Concrete implementation communicating with the Node.js backend.
class LegalQuestionRepositoryImpl implements LegalQuestionRepository {
  LegalQuestionRepositoryImpl({ApiClient? client})
    : _client = client ?? ApiClient();

  final ApiClient _client;

  @override
  Future<LegalQuestionResponse> askQuestion(String question) async {
    final trimmed = question.trim();

    if (trimmed.isEmpty) {
      throw ApiException.badRequest('Legal question cannot be blank.');
    }

    if (trimmed.length > ApiConfig.maxQuestionLength) {
      throw ApiException.badRequest(
        'Question must be at most ${ApiConfig.maxQuestionLength} characters.',
      );
    }

    final request = LegalQuestionRequest(question: trimmed);

    final responseJson = await _client.post(
      ApiConfig.questionEndpoint,
      request.toJson(),
    );

    return LegalQuestionResponse.fromJson(responseJson);
  }
}
