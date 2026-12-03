import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_typography.dart';

/// UserMessageBubble: Right-aligned, Espresso fill, canvas-color text in bodyLarge.
/// Corner radius 16 (bottom-right 4), 12x16 padding, maximum width 85% of content width.
class UserMessageBubble extends StatelessWidget {
  const UserMessageBubble({super.key, required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.centerRight,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final maxWidth = constraints.maxWidth * 0.85;

          return ConstrainedBox(
            constraints: BoxConstraints(maxWidth: maxWidth),
            child: Container(
              padding: const EdgeInsets.symmetric(
                horizontal: 16.0,
                vertical: 12.0,
              ),
              decoration: const BoxDecoration(
                color: AppColors.espresso,
                borderRadius: AppRadius.userBubble,
              ),
              child: Text(
                message,
                style: AppTypography.bodyLarge.copyWith(
                  color: AppColors.canvas,
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}
