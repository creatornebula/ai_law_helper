import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_typography.dart';
import 'secondary_button.dart';

/// ErrorPanel: Surface fill, 1 px error-color border, radius 16, 16 padding,
/// leading error_outline icon in error color, message in bodyMedium,
/// and an optional SecondaryButton "Try again". Never shows technical details.
class ErrorPanel extends StatelessWidget {
  const ErrorPanel({
    super.key,
    required this.message,
    this.onRetry,
    this.retryLabel = 'Try again',
  });

  final String message;
  final VoidCallback? onRetry;
  final String retryLabel;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16.0),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: AppRadius.radius16,
        border: Border.all(color: AppColors.error, width: 1.0),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(
                Icons.error_outline,
                size: 24.0,
                color: AppColors.error,
              ),
              const SizedBox(width: 12.0),
              Expanded(child: Text(message, style: AppTypography.bodyMedium)),
            ],
          ),
          if (onRetry != null) ...[
            const SizedBox(height: 16.0),
            SecondaryButton(label: retryLabel, onPressed: onRetry),
          ],
        ],
      ),
    );
  }
}
