import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_spacing.dart';
import '../../core/theme/app_typography.dart';
import '../../core/utils/date_formatter.dart';
import '../../core/widgets/app_dialogs.dart';
import '../../core/widgets/assistant_answer_panel.dart';
import '../../core/widgets/info_banner.dart';
import '../../core/widgets/section_header.dart';
import '../../core/widgets/source_card.dart';
import '../../core/widgets/user_message_bubble.dart';
import '../../data/models/saved_answer.dart';

/// Detailed view of a saved legal answer adhering strictly to Section 8 of the design specification:
/// - AppBar with title "Saved Answer" and back button.
/// - Top Pale Slate tint banner: "Saved answer from `<date>`. This was not freshly retrieved."
/// - Original question in UserMessageBubble.
/// - Full answer in AssistantAnswerPanel with copy actions.
/// - Retrieved sources section with SourceCards.
class SavedAnswerDetailView extends StatelessWidget {
  const SavedAnswerDetailView({
    super.key,
    required this.savedAnswer,
    this.onDelete,
  });

  final SavedAnswer savedAnswer;
  final VoidCallback? onDelete;

  Future<void> _handleDelete(BuildContext context) async {
    final confirmed = await AppDialogs.showConfirmDialog(
      context: context,
      title: 'Delete saved answer?',
      message: 'This will remove this saved answer from your device storage.',
      confirmLabel: 'Delete',
      isDestructive: true,
    );

    if (confirmed == true && context.mounted) {
      onDelete?.call();
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final dateFormatted = DateFormatter.formatDate(savedAnswer.savedAt);
    final citations = savedAnswer.sources
        .map((s) => s.citationText)
        .where((c) => c.isNotEmpty)
        .join('\n\n');

    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: AppBar(
        titleSpacing: 0,
        backgroundColor: AppColors.canvas,
        elevation: 0,
        scrolledUnderElevation: 0,
        toolbarHeight: 56.0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: AppColors.espresso),
          tooltip: 'Back',
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: const Text('Saved Answer', style: AppTypography.headlineMedium),
        actions: [
          if (onDelete != null)
            IconButton(
              icon: const Icon(Icons.delete_outline, color: AppColors.error),
              tooltip: 'Delete saved answer',
              onPressed: () => _handleDelete(context),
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
                child: SingleChildScrollView(
                  padding: EdgeInsets.symmetric(
                    horizontal: gutter,
                    vertical: AppSpacing.s16,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // 1. Pale Slate tint disclaimer banner at top
                      InfoBanner(
                        text:
                            'Saved answer from $dateFormatted. This was not freshly retrieved.',
                      ),
                      const SizedBox(height: AppSpacing.s16),

                      // 2. Original question bubble
                      UserMessageBubble(message: savedAnswer.question),
                      const SizedBox(height: AppSpacing.s16),

                      // 3. Assistant Answer Panel
                      AssistantAnswerPanel(
                        answer: savedAnswer.answer,
                        citationsText: citations.isNotEmpty ? citations : null,
                        isSaved: true,
                      ),
                      const SizedBox(height: AppSpacing.s16),

                      // 4. Stored sources section
                      if (savedAnswer.sources.isNotEmpty) ...[
                        SectionHeader(
                          title: 'Retrieved sources',
                          count: savedAnswer.sources.length,
                        ),
                        const SizedBox(height: AppSpacing.s8),
                        ...savedAnswer.sources.map((source) {
                          return Padding(
                            padding: const EdgeInsets.only(
                              bottom: AppSpacing.s8,
                            ),
                            child: SourceCard(source: source),
                          );
                        }),
                        const SizedBox(height: AppSpacing.s4),
                        Text(
                          'These are the provisions that were retrieved for this answer when it was saved.',
                          style: AppTypography.bodySmallSecondary,
                        ),
                      ] else ...[
                        const InfoBanner(
                          text: 'No sources were stored with this answer.',
                        ),
                      ],
                      const SizedBox(height: AppSpacing.s24),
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
}
