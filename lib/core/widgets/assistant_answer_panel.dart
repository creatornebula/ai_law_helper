import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_spacing.dart';
import '../theme/app_typography.dart';
import 'app_snackbars.dart';
import 'text_action.dart';

/// AssistantAnswerPanel: Editorial surface displaying the AI-generated answer
/// formatted for calm legal reading, with citation and copy actions.
class AssistantAnswerPanel extends StatelessWidget {
  const AssistantAnswerPanel({
    super.key,
    required this.answer,
    this.citationsText,
    this.onSave,
    this.isSaved = false,
  });

  final String answer;
  final String? citationsText;
  final VoidCallback? onSave;
  final bool isSaved;

  void _copyAnswer(BuildContext context) {
    Clipboard.setData(ClipboardData(text: answer));
    AppSnackbars.showSuccess(context, 'Answer copied to clipboard');
  }

  void _copyCitation(BuildContext context) {
    if (citationsText != null && citationsText!.trim().isNotEmpty) {
      Clipboard.setData(ClipboardData(text: citationsText!.trim()));
      AppSnackbars.showSuccess(context, 'Citation copied');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(AppSpacing.s16),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: AppRadius.radius16,
        border: Border.all(color: AppColors.dividerSubtle, width: 1.0),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Top row: 20 dp balance icon in Espresso + labelSmall "AI Law Helper"
          const Row(
            children: [
              Icon(Icons.balance, size: 20.0, color: AppColors.espresso),
              SizedBox(width: 8.0),
              Text('AI Law Helper', style: AppTypography.labelSmall),
            ],
          ),
          const SizedBox(height: AppSpacing.s16),

          // Structured answer text with legal reading typography
          _buildStructuredAnswer(context, answer),

          const SizedBox(height: AppSpacing.s16),
          const Divider(height: 1.0, color: AppColors.dividerSubtle),
          const SizedBox(height: AppSpacing.s8),

          // Answer action row
          LayoutBuilder(
            builder: (context, constraints) {
              final isNarrow = constraints.maxWidth < 360.0;

              if (isNarrow) {
                return Row(
                  children: [
                    Semantics(
                      label: 'Copy answer',
                      child: IconButton(
                        icon: const Icon(Icons.copy, size: 20.0),
                        tooltip: 'Copy answer',
                        color: AppColors.espresso,
                        onPressed: () => _copyAnswer(context),
                      ),
                    ),
                    if (citationsText != null && citationsText!.isNotEmpty)
                      Semantics(
                        label: 'Copy citation',
                        child: IconButton(
                          icon: const Icon(Icons.format_quote, size: 20.0),
                          tooltip: 'Copy citation',
                          color: AppColors.espresso,
                          onPressed: () => _copyCitation(context),
                        ),
                      ),
                    if (onSave != null)
                      Semantics(
                        label: isSaved ? 'Saved' : 'Save answer',
                        child: IconButton(
                          icon: Icon(
                            isSaved ? Icons.bookmark : Icons.bookmark_border,
                            size: 20.0,
                          ),
                          tooltip: isSaved ? 'Saved' : 'Save answer',
                          color: AppColors.espresso,
                          onPressed: onSave,
                        ),
                      ),
                  ],
                );
              }

              return Wrap(
                spacing: 8.0,
                runSpacing: 4.0,
                children: [
                  TextAction(
                    label: 'Copy answer',
                    icon: Icons.copy,
                    onPressed: () => _copyAnswer(context),
                  ),
                  if (citationsText != null && citationsText!.isNotEmpty)
                    TextAction(
                      label: 'Copy citation',
                      icon: Icons.format_quote,
                      onPressed: () => _copyCitation(context),
                    ),
                  if (onSave != null)
                    TextAction(
                      label: isSaved ? 'Saved' : 'Save answer',
                      icon: isSaved ? Icons.bookmark : Icons.bookmark_border,
                      onPressed: onSave,
                    ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }

  /// Safe structured renderer for answers (handles paragraphs, lists, bold emphasis).
  Widget _buildStructuredAnswer(BuildContext context, String rawText) {
    final lines = rawText.split('\n');
    final widgets = <Widget>[];

    for (int i = 0; i < lines.length; i++) {
      final line = lines[i].trim();
      if (line.isEmpty) continue;

      // Heading: e.g. "### Heading"
      if (line.startsWith('#')) {
        final headingText = line.replaceFirst(RegExp(r'^#+\s*'), '');
        widgets.add(
          Padding(
            padding: const EdgeInsets.only(top: 8.0, bottom: 4.0),
            child: Text(headingText, style: AppTypography.titleSmall),
          ),
        );
      }
      // List items: e.g. "* item", "- item", "1. item"
      else if (RegExp(r'^(\*|-|\d+\.)\s+').hasMatch(line)) {
        final bulletMatch = RegExp(r'^(\*|-|\d+\.)\s+').firstMatch(line)!;
        final bullet = bulletMatch.group(1)!;
        final itemText = line.substring(bulletMatch.end);

        widgets.add(
          Padding(
            padding: const EdgeInsets.only(left: 20.0, top: 4.0, bottom: 4.0),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  width: 16.0,
                  child: Text(
                    bullet.startsWith(RegExp(r'\d')) ? bullet : '•',
                    style: AppTypography.bodyLarge.copyWith(
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                const SizedBox(width: 4.0),
                Expanded(child: _buildRichTextWithEmphasis(itemText)),
              ],
            ),
          ),
        );
      }
      // Standard paragraphs
      else {
        widgets.add(
          Padding(
            padding: const EdgeInsets.only(bottom: 12.0),
            child: _buildRichTextWithEmphasis(line),
          ),
        );
      }
    }

    if (widgets.isEmpty) {
      return Text(rawText, style: AppTypography.bodyLarge);
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: widgets,
    );
  }

  /// Parses **bold** spans for weight 600 emphasis.
  Widget _buildRichTextWithEmphasis(String text) {
    final spans = <InlineSpan>[];
    final parts = text.split('**');

    for (int i = 0; i < parts.length; i++) {
      if (parts[i].isEmpty) continue;
      final isBold = i % 2 == 1;

      spans.add(
        TextSpan(
          text: parts[i],
          style: isBold
              ? AppTypography.bodyLarge.copyWith(fontWeight: FontWeight.w600)
              : AppTypography.bodyLarge,
        ),
      );
    }

    return Text.rich(TextSpan(children: spans));
  }
}
