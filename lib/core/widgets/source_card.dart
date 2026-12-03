import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../data/models/legal_source.dart';
import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_spacing.dart';
import '../theme/app_typography.dart';
import 'app_snackbars.dart';
import 'text_action.dart';

/// SourceCard: Displays a retrieved legal provision with expandable statutory excerpt
/// and verified authority metadata.
class SourceCard extends StatefulWidget {
  const SourceCard({
    super.key,
    required this.source,
    this.initiallyExpanded = false,
  });

  final LegalSource source;
  final bool initiallyExpanded;

  @override
  State<SourceCard> createState() => _SourceCardState();
}

class _SourceCardState extends State<SourceCard> {
  late bool _isExpanded = widget.initiallyExpanded;

  void _toggleExpanded() {
    setState(() => _isExpanded = !_isExpanded);
  }

  void _copyCitation(BuildContext context) {
    Clipboard.setData(ClipboardData(text: widget.source.citationText));
    AppSnackbars.showSuccess(context, 'Citation copied');
  }

  void _copyLink(BuildContext context) {
    if (widget.source.sourceUrl != null) {
      Clipboard.setData(ClipboardData(text: widget.source.sourceUrl!));
      AppSnackbars.showSuccess(context, 'Link copied');
    }
  }

  @override
  Widget build(BuildContext context) {
    final source = widget.source;
    final hasSubtitle = source.displaySubtitle.isNotEmpty;

    return Container(
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: AppRadius.radius12,
        border: Border.all(color: AppColors.dividerSubtle, width: 1.0),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Header row (always visible, whole row tappable, minimum 56 dp)
          InkWell(
            onTap: _toggleExpanded,
            borderRadius: AppRadius.radius12,
            child: ConstrainedBox(
              constraints: const BoxConstraints(minHeight: 56.0),
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16.0,
                  vertical: 12.0,
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    Container(
                      width: 36.0,
                      height: 36.0,
                      decoration: const BoxDecoration(
                        color: AppColors.paleSlateTint,
                        shape: BoxShape.circle,
                      ),
                      child: const Center(
                        child: Icon(
                          Icons.article_outlined,
                          size: 20.0,
                          color: AppColors.espresso,
                        ),
                      ),
                    ),
                    const SizedBox(width: 12.0),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            source.displayTitle,
                            style: AppTypography.titleSmall,
                            maxLines: 3,
                            overflow: TextOverflow.ellipsis,
                          ),
                          if (hasSubtitle) ...[
                            const SizedBox(height: 2.0),
                            Text(
                              source.displaySubtitle,
                              style: AppTypography.bodySmallSecondary,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ],
                        ],
                      ),
                    ),
                    const SizedBox(width: 8.0),
                    AnimatedRotation(
                      turns: _isExpanded ? 0.5 : 0.0,
                      duration: const Duration(milliseconds: 200),
                      curve: Curves.easeOut,
                      child: const Icon(
                        Icons.expand_more,
                        size: 24.0,
                        color: AppColors.espresso,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // Expandable body with 200 ms ease-out animation
          AnimatedSize(
            duration: const Duration(milliseconds: 200),
            curve: Curves.easeOut,
            child: _isExpanded
                ? Padding(
                    padding: const EdgeInsets.fromLTRB(16.0, 0.0, 16.0, 16.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Divider(
                          height: 1.0,
                          color: AppColors.dividerSubtle,
                        ),
                        const SizedBox(height: AppSpacing.s12),

                        // Excerpt block: Vanilla Custard fill, radius 8, 12 padding, selectable text
                        Container(
                          padding: const EdgeInsets.all(12.0),
                          decoration: const BoxDecoration(
                            color: AppColors.vanillaCustard,
                            borderRadius: AppRadius.radius8,
                          ),
                          child: SelectableText(
                            source.text,
                            style: AppTypography.bodyMedium,
                          ),
                        ),

                        const SizedBox(height: AppSpacing.s12),

                        // Returned metadata label/value rows
                        if (source.chapterTitle != null)
                          _buildMetaRow('Chapter', source.chapterTitle!),
                        if (source.sourceAuthority != null)
                          _buildMetaRow(
                            'Source authority',
                            source.sourceAuthority!,
                          ),
                        if (source.effectiveFrom != null)
                          _buildMetaRow(
                            'Effective from',
                            source.effectiveFrom!,
                          ),
                        _buildMetaRow(
                          'Verification status',
                          source.verificationStatus,
                        ),

                        const SizedBox(height: AppSpacing.s8),

                        // Action row
                        Row(
                          children: [
                            TextAction(
                              label: 'Copy citation',
                              icon: Icons.copy,
                              onPressed: () => _copyCitation(context),
                            ),
                            if (source.hasValidUrl) ...[
                              const SizedBox(width: 8.0),
                              TextAction(
                                label: 'Copy link',
                                icon: Icons.link,
                                onPressed: () => _copyLink(context),
                              ),
                            ],
                          ],
                        ),
                      ],
                    ),
                  )
                : const SizedBox.shrink(),
          ),
        ],
      ),
    );
  }

  Widget _buildMetaRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 4.0),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 130.0,
            child: Text(label, style: AppTypography.labelSmallSecondary),
          ),
          Expanded(child: Text(value, style: AppTypography.bodyMedium)),
        ],
      ),
    );
  }
}
