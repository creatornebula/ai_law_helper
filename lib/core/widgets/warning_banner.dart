import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_typography.dart';

/// WarningBanner: Toasted Almond tint fill with 1 px Toasted Almond border,
/// leading warning_amber icon in Espresso, Espresso text.
class WarningBanner extends StatelessWidget {
  const WarningBanner({super.key, required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16.0),
      decoration: BoxDecoration(
        color: AppColors.toastedAlmondTint,
        borderRadius: AppRadius.radius12,
        border: Border.all(color: AppColors.toastedAlmond, width: 1.0),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(
            Icons.warning_amber,
            size: 20.0,
            color: AppColors.espresso,
          ),
          const SizedBox(width: 12.0),
          Expanded(
            child: Text(
              text,
              style: AppTypography.bodySmall.copyWith(
                color: AppColors.espresso,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
