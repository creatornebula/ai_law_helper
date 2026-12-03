import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_typography.dart';

/// TextAction: Espresso text with optional leading icon, 48 dp minimum height.
/// Used for answer action rows, section header actions, dialog cancel buttons.
class TextAction extends StatelessWidget {
  const TextAction({
    super.key,
    required this.label,
    this.onPressed,
    this.icon,
    this.textColor,
  });

  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final Color? textColor;

  @override
  Widget build(BuildContext context) {
    final effectiveColor = textColor ?? AppColors.espresso;

    return TextButton(
      onPressed: onPressed,
      style: TextButton.styleFrom(
        minimumSize: const Size(48.0, 48.0),
        foregroundColor: effectiveColor,
        shape: const RoundedRectangleBorder(borderRadius: AppRadius.radius12),
        textStyle: AppTypography.labelLarge,
        padding: const EdgeInsets.symmetric(horizontal: 12.0, vertical: 8.0),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 20.0, color: effectiveColor),
            const SizedBox(width: 6.0),
          ],
          Text(
            label,
            style: AppTypography.labelLarge.copyWith(color: effectiveColor),
          ),
        ],
      ),
    );
  }
}
