import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_typography.dart';
import 'text_action.dart';

/// AppDialogs helper for displaying brand-compliant dialogs and confirmation sheets.
class AppDialogs {
  AppDialogs._();

  /// Shows a confirmation dialog with title, message, cancel TextAction,
  /// and an optional destructive confirm button.
  static Future<bool?> showConfirmDialog({
    required BuildContext context,
    required String title,
    required String message,
    String cancelLabel = 'Cancel',
    String confirmLabel = 'Confirm',
    bool isDestructive = false,
  }) {
    return showDialog<bool>(
      context: context,
      builder: (context) {
        return AlertDialog(
          backgroundColor: AppColors.surface,
          shape: const RoundedRectangleBorder(borderRadius: AppRadius.radius24),
          title: Text(title, style: AppTypography.titleMedium),
          content: Text(message, style: AppTypography.bodyMedium),
          actionsAlignment: MainAxisAlignment.end,
          actions: [
            TextAction(
              label: cancelLabel,
              onPressed: () => Navigator.of(context).pop(false),
            ),
            if (isDestructive)
              FilledButton(
                onPressed: () => Navigator.of(context).pop(true),
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.error,
                  foregroundColor: AppColors.onError,
                  shape: const RoundedRectangleBorder(
                    borderRadius: AppRadius.radius12,
                  ),
                  minimumSize: const Size(48.0, 48.0),
                ),
                child: Text(
                  confirmLabel,
                  style: AppTypography.labelLarge.copyWith(
                    color: AppColors.onError,
                  ),
                ),
              )
            else
              FilledButton(
                onPressed: () => Navigator.of(context).pop(true),
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.espresso,
                  foregroundColor: AppColors.canvas,
                  shape: const RoundedRectangleBorder(
                    borderRadius: AppRadius.radius12,
                  ),
                  minimumSize: const Size(48.0, 48.0),
                ),
                child: Text(
                  confirmLabel,
                  style: AppTypography.labelLarge.copyWith(
                    color: AppColors.canvas,
                  ),
                ),
              ),
          ],
        );
      },
    );
  }
}
