import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_spacing.dart';
import '../../core/theme/app_typography.dart';
import '../../core/widgets/app_dialogs.dart';
import '../../core/widgets/app_snackbars.dart';
import '../../core/widgets/assistant_answer_panel.dart';
import '../../core/widgets/composer.dart';
import '../../core/widgets/error_panel.dart';
import '../../core/widgets/info_banner.dart';
import '../../core/widgets/loading_panel.dart';
import '../../core/widgets/prompt_tile.dart';
import '../../core/widgets/section_header.dart';
import '../../core/widgets/source_card.dart';
import '../../core/widgets/user_message_bubble.dart';
import 'chat_controller.dart';
import 'chat_state.dart';

/// Ask AI interactive conversation screen adhering strictly to Section 8 specification.
class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key, this.controller, this.initialDraft});

  final ChatController? controller;
  final String? initialDraft;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  late final ChatController _controller;
  late final TextEditingController _composerController;
  final ScrollController _scrollController = ScrollController();

  static const List<String> _samplePrompts = [
    'What is theft under BNS Section 303?',
    'What is the punishment for theft under Section 303?',
    'What happens if someone voluntarily causes hurt upon grave and sudden provocation?',
    'What does the law say about moving movable property without consent?',
  ];

  @override
  void initState() {
    super.initState();
    _controller = widget.controller ?? ChatController();
    _composerController = TextEditingController(
      text: widget.initialDraft ?? '',
    );
    _controller.addListener(_onControllerUpdate);
  }

  @override
  void didUpdateWidget(covariant ChatScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.initialDraft != null &&
        widget.initialDraft != oldWidget.initialDraft &&
        widget.initialDraft!.isNotEmpty) {
      _composerController.text = widget.initialDraft!;
    }
  }

  void _onControllerUpdate() {
    setState(() {});
    _scrollToBottom();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || !_scrollController.hasClients) return;
      if (_scrollController.position.maxScrollExtent > 0) {
        final disableMotion =
            MediaQuery.maybeOf(context)?.disableAnimations ?? false;
        if (disableMotion) {
          _scrollController.jumpTo(_scrollController.position.maxScrollExtent);
        } else {
          _scrollController.animateTo(
            _scrollController.position.maxScrollExtent,
            duration: const Duration(milliseconds: 200),
            curve: Curves.easeOut,
          );
        }
      }
    });
  }

  @override
  void dispose() {
    _controller.removeListener(_onControllerUpdate);
    if (widget.controller == null) {
      _controller.dispose();
    }
    _composerController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _handleSend(String question) async {
    _composerController.clear();
    final error = await _controller.submitQuestion(question);
    if (error != null) {
      // Restore question text into composer on failure so the user can retry or edit
      _composerController.text = question;
    }
  }

  void _handlePromptSelect(String prompt) {
    _composerController.text = prompt;
  }

  Future<void> _handleNewConversation() async {
    final hasDraft = _composerController.text.trim().isNotEmpty;
    final hasMessages = _controller.hasMessages;

    if (!hasDraft && !hasMessages) {
      return;
    }

    if (hasDraft || hasMessages) {
      final confirmed = await AppDialogs.showConfirmDialog(
        context: context,
        title: 'Start new conversation?',
        message:
            'This will clear the current conversation and any unsent draft.',
        confirmLabel: 'New conversation',
      );

      if (confirmed == true) {
        _composerController.clear();
        _controller.clearConversation();
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: AppBar(
        automaticallyImplyLeading: false,
        titleSpacing: 16.0,
        backgroundColor: AppColors.canvas,
        elevation: 0,
        scrolledUnderElevation: 0,
        toolbarHeight: 56.0,
        title: const Text('Ask AI', style: AppTypography.headlineMedium),
        actions: [
          IconButton(
            icon: const Icon(Icons.add_comment_outlined, size: 24.0),
            tooltip: 'New conversation',
            color: AppColors.espresso,
            onPressed: _handleNewConversation,
          ),
        ],
      ),
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            final width = constraints.maxWidth;
            final gutter = AppSpacing.gutter(width);
            final maxContentWidth = width >= 840
                ? AppSpacing.maxChatContentWidthExpanded
                : (width >= 600
                      ? AppSpacing.maxContentWidthMedium
                      : double.infinity);

            return Align(
              alignment: Alignment.topCenter,
              child: ConstrainedBox(
                constraints: BoxConstraints(maxWidth: maxContentWidth),
                child: Padding(
                  padding: EdgeInsets.symmetric(horizontal: gutter),
                  child: Column(
                    children: [
                      // Scrollable conversation area or welcome state
                      Expanded(
                        child: _controller.hasMessages
                            ? _buildConversationList()
                            : _buildWelcomeState(),
                      ),

                      // Pinned composer at bottom
                      Padding(
                        padding: const EdgeInsets.symmetric(
                          vertical: AppSpacing.s12,
                        ),
                        child: Composer(
                          controller: _composerController,
                          onSend: _handleSend,
                          isLoading: _controller.isLoading,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  /// Welcome state displayed before any questions are sent.
  Widget _buildWelcomeState() {
    return SingleChildScrollView(
      controller: _scrollController,
      padding: const EdgeInsets.symmetric(vertical: AppSpacing.s24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Container(
            width: 56.0,
            height: 56.0,
            decoration: const BoxDecoration(
              color: AppColors.paleSlate,
              shape: BoxShape.circle,
            ),
            child: const Center(
              child: Icon(Icons.balance, size: 28.0, color: AppColors.espresso),
            ),
          ),
          const SizedBox(height: AppSpacing.s16),
          const Text(
            'Ask about Indian law',
            style: AppTypography.headlineMedium,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: AppSpacing.s8),
          ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 360.0),
            child: Text(
              'Describe your situation or question in plain language.',
              style: AppTypography.bodyMediumSecondary,
              textAlign: TextAlign.center,
            ),
          ),
          const SizedBox(height: AppSpacing.s4),
          Text(
            'Each question is answered on its own.',
            style: AppTypography.bodySmallSecondary,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: AppSpacing.s24),

          // 3-4 PromptTiles
          ..._samplePrompts.map((prompt) {
            return Padding(
              padding: const EdgeInsets.only(bottom: AppSpacing.s8),
              child: PromptTile(
                prompt: prompt,
                onTap: () => _handlePromptSelect(prompt),
              ),
            );
          }),
        ],
      ),
    );
  }

  /// Scrolling list with 16 spacing between message entries.
  Widget _buildConversationList() {
    final messages = _controller.messages;

    return ListView.builder(
      controller: _scrollController,
      padding: const EdgeInsets.symmetric(vertical: AppSpacing.s16),
      itemCount: messages.length,
      itemBuilder: (context, index) {
        final message = messages[index];
        return _buildAnimatedMessageItem(message);
      },
    );
  }

  Widget _buildAnimatedMessageItem(ChatMessage message) {
    final disableMotion =
        MediaQuery.maybeOf(context)?.disableAnimations ?? false;
    if (disableMotion) {
      return Padding(
        padding: const EdgeInsets.only(bottom: AppSpacing.s16),
        child: _buildMessageContent(message),
      );
    }

    return TweenAnimationBuilder<double>(
      key: ValueKey(message.id),
      tween: Tween<double>(begin: 0.0, end: 1.0),
      duration: const Duration(milliseconds: 200),
      curve: Curves.easeOut,
      builder: (context, value, child) {
        return Opacity(
          opacity: value,
          child: Transform.translate(
            offset: Offset(0, 8.0 * (1.0 - value)),
            child: child,
          ),
        );
      },
      child: Padding(
        padding: const EdgeInsets.only(bottom: AppSpacing.s16),
        child: _buildMessageContent(message),
      ),
    );
  }

  Widget _buildMessageContent(ChatMessage message) {
    switch (message.type) {
      case ChatMessageType.user:
        return UserMessageBubble(message: message.userText ?? '');

      case ChatMessageType.loading:
        return const LoadingPanel();

      case ChatMessageType.error:
        return ErrorPanel(
          message: message.errorMessage ?? 'An error occurred.',
          retryLabel: 'Try again',
          onRetry: () {
            if (message.failedQuestion != null) {
              _handleSend(message.failedQuestion!);
            }
          },
        );

      case ChatMessageType.assistant:
        final questionText = message.question ?? '';
        final isSaved =
            questionText.isNotEmpty && _controller.isAnswerSaved(questionText);

        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Assistant Answer Panel
            AssistantAnswerPanel(
              answer: message.answerText,
              citationsText: message.allCitationsText,
              isSaved: isSaved,
              onSave: questionText.isNotEmpty
                  ? () async {
                      final saved = await _controller.toggleSaveAnswer(
                        question: questionText,
                        answer: message.answerText,
                        sources: message.sources,
                      );
                      if (mounted) {
                        AppSnackbars.showSuccess(
                          context,
                          saved ? 'Answer saved' : 'Answer removed from saved',
                        );
                      }
                    }
                  : null,
            ),

            const SizedBox(height: AppSpacing.s16),

            // Retrieved Sources section
            if (message.sources.isNotEmpty) ...[
              SectionHeader(
                title: 'Retrieved sources',
                count: message.sources.length,
              ),
              const SizedBox(height: AppSpacing.s8),
              ...message.sources.map((source) {
                return Padding(
                  padding: const EdgeInsets.only(bottom: AppSpacing.s8),
                  child: SourceCard(source: source),
                );
              }),
              const SizedBox(height: AppSpacing.s4),
              Text(
                'These are the provisions the system retrieved for your question. Review them yourself, since not every one may be relevant.',
                style: AppTypography.bodySmallSecondary,
              ),
            ] else ...[
              const InfoBanner(
                text: 'No sources were returned for this answer.',
              ),
            ],
          ],
        );
    }
  }
}
