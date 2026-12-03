import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_typography.dart';

/// SecondaryButton: Transparent, 1.5 px Espresso border, Espresso text, height 48, radius 12.
class SecondaryButton extends StatelessWidget {
  const SecondaryButton({
    super.key,
    required this.label,
    this.onPressed,
    this.icon,
    this.isFullWidth = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final bool isFullWidth;

  @override
  Widget build(BuildContext context) {
    final button = OutlinedButton(
      onPressed: onPressed,
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(48.0, 48.0),
        maximumSize: const Size(double.infinity, 48.0),
        foregroundColor: AppColors.espresso,
        backgroundColor: Colors.transparent,
        elevation: 0,
        side: const BorderSide(color: AppColors.espresso, width: 1.5),
        shape: const RoundedRectangleBorder(borderRadius: AppRadius.radius12),
        textStyle: AppTypography.labelLarge,
        padding: const EdgeInsets.symmetric(horizontal: 16.0),
      ),
      child: Row(
        mainAxisSize: isFullWidth ? MainAxisSize.max : MainAxisSize.min,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 20.0, color: AppColors.espresso),
            const SizedBox(width: 8.0),
          ],
          Text(
            label,
            style: AppTypography.labelLarge.copyWith(color: AppColors.espresso),
          ),
        ],
      ),
    );

    if (isFullWidth) {
      return SizedBox(width: double.infinity, child: button);
    }
    return button;
  }
}
