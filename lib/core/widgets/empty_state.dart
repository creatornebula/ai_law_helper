import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_spacing.dart';
import '../theme/app_typography.dart';
import 'primary_button.dart';
import 'secondary_button.dart';

/// EmptyState: Centered column with a 56 dp Pale Slate circle containing a 28 dp Espresso icon,
/// headlineMedium title, bodyMedium secondary text (max width 320),
/// and an optional PrimaryButton or SecondaryButton. 24 spacing between elements.
class EmptyState extends StatelessWidget {
  const EmptyState({
    super.key,
    required this.icon,
    required this.title,
    required this.message,
    this.primaryActionLabel,
    this.onPrimaryAction,
    this.secondaryActionLabel,
    this.onSecondaryAction,
  });

  final IconData icon;
  final String title;
  final String message;
  final String? primaryActionLabel;
  final VoidCallback? onPrimaryAction;
  final String? secondaryActionLabel;
  final VoidCallback? onSecondaryAction;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.s24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Container(
              width: 56.0,
              height: 56.0,
              decoration: const BoxDecoration(
                color: AppColors.paleSlate,
                shape: BoxShape.circle,
              ),
              child: Center(
                child: Icon(icon, size: 28.0, color: AppColors.espresso),
              ),
            ),
            const SizedBox(height: AppSpacing.s24),
            Text(
              title,
              style: AppTypography.headlineMedium,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: AppSpacing.s24),
            ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 320.0),
              child: Text(
                message,
                style: AppTypography.bodyMediumSecondary,
                textAlign: TextAlign.center,
              ),
            ),
            if (primaryActionLabel != null || secondaryActionLabel != null) ...[
              const SizedBox(height: AppSpacing.s24),
              if (primaryActionLabel != null)
                PrimaryButton(
                  label: primaryActionLabel!,
                  onPressed: onPrimaryAction,
                ),
              if (secondaryActionLabel != null)
                SecondaryButton(
                  label: secondaryActionLabel!,
                  onPressed: onSecondaryAction,
                ),
            ],
          ],
        ),
      ),
    );
  }
}
