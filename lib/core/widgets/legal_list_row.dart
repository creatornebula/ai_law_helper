import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_spacing.dart';
import '../theme/app_typography.dart';

/// Reusable list row for History and Saved answer lists adhering strictly to
/// Section 7 of the design specification:
/// - Surface card, radius 16, 16 padding.
/// - Question in titleSmall (2 lines, ellipsis).
/// - bodySmall secondary-color date line.
/// - Up to 2 Pale Slate badges (labelSmall) for source titles with a "+N" badge for the rest.
/// - Trailing overflow menu (more_vert, 48x48) with Delete.
/// - No swipe-only actions.
class LegalListRow extends StatelessWidget {
  const LegalListRow({
    super.key,
    required this.question,
    required this.dateText,
    this.sourceTitles = const [],
    this.onTap,
    this.onDelete,
  });

  final String question;
  final String dateText;
  final List<String> sourceTitles;
  final VoidCallback? onTap;
  final VoidCallback? onDelete;

  @override
  Widget build(BuildContext context) {
    return Card(
      color: AppColors.surface,
      elevation: 0,
      shape: const RoundedRectangleBorder(
        borderRadius: AppRadius.radius16,
        side: BorderSide(color: AppColors.dividerSubtle, width: 1.0),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Main content
          Expanded(
            child: InkWell(
              borderRadius: const BorderRadius.horizontal(
                left: Radius.circular(16.0),
                right: Radius.circular(8.0),
              ),
              onTap: onTap,
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.s16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Question text (up to 2 lines, ellipsis)
                    Text(
                      question,
                      style: AppTypography.titleSmall,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: AppSpacing.s4),

                    // Date line
                    Text(dateText, style: AppTypography.bodySmallSecondary),

                    // Badges row (if any source titles exist)
                    if (sourceTitles.isNotEmpty) ...[
                      const SizedBox(height: AppSpacing.s8),
                      _buildSourceBadges(),
                    ],
                  ],
                ),
              ),
            ),
          ),

          // Trailing overflow menu (more_vert, 48x48 touch target)
          if (onDelete != null)
            Padding(
              padding: const EdgeInsets.only(top: 4.0, right: 4.0),
              child: Semantics(
                label: 'More options',
                child: SizedBox(
                  width: 48.0,
                  height: 48.0,
                  child: PopupMenuButton<String>(
                    icon: const Icon(
                      Icons.more_vert,
                      size: 24.0,
                      color: AppColors.espresso,
                    ),
                    tooltip: 'Options',
                    color: AppColors.surface,
                    elevation: 4,
                    shape: const RoundedRectangleBorder(
                      borderRadius: AppRadius.radius12,
                    ),
                    onSelected: (value) {
                      if (value == 'delete') {
                        onDelete?.call();
                      }
                    },
                    itemBuilder: (context) => [
                      const PopupMenuItem(
                        value: 'delete',
                        child: Row(
                          children: [
                            Icon(
                              Icons.delete_outline,
                              size: 20.0,
                              color: AppColors.error,
                            ),
                            SizedBox(width: 8.0),
                            Text(
                              'Delete',
                              style: TextStyle(
                                color: AppColors.error,
                                fontSize: 14.0,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildSourceBadges() {
    final visibleSources = sourceTitles.take(2).toList();
    final remainingCount = sourceTitles.length - visibleSources.length;

    return Wrap(
      spacing: 6.0,
      runSpacing: 4.0,
      children: [
        ...visibleSources.map((title) => _buildBadge(title)),
        if (remainingCount > 0) _buildBadge('+$remainingCount'),
      ],
    );
  }

  Widget _buildBadge(String text) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8.0, vertical: 2.0),
      decoration: BoxDecoration(
        color: AppColors.paleSlate,
        borderRadius: BorderRadius.circular(8.0),
      ),
      child: Text(
        text,
        style: AppTypography.labelSmall.copyWith(color: AppColors.espresso),
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
      ),
    );
  }
}
