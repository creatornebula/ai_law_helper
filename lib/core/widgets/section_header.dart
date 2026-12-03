import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_typography.dart';
import 'text_action.dart';

/// SectionHeader: titleMedium text with optional count badge (Pale Slate pill)
/// and optional trailing TextAction.
class SectionHeader extends StatelessWidget {
  const SectionHeader({
    super.key,
    required this.title,
    this.count,
    this.actionLabel,
    this.onActionPressed,
  });

  final String title;
  final int? count;
  final String? actionLabel;
  final VoidCallback? onActionPressed;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Text(title, style: AppTypography.titleMedium),
        if (count != null) ...[
          const SizedBox(width: 8.0),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8.0, vertical: 2.0),
            decoration: const BoxDecoration(
              color: AppColors.paleSlate,
              borderRadius: AppRadius.radiusPill,
            ),
            child: Text(
              '$count',
              style: AppTypography.labelSmall.copyWith(
                color: AppColors.espresso,
              ),
            ),
          ),
        ],
        const Spacer(),
        if (actionLabel != null && onActionPressed != null)
          TextAction(label: actionLabel!, onPressed: onActionPressed),
      ],
    );
  }
}
