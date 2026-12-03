import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_typography.dart';

/// InfoBanner: Pale Slate tint fill, radius 12, 16 padding,
/// leading info_outline icon (20 in Espresso), bodySmall text in Espresso.
/// Always fully visible, non-collapsible.
class InfoBanner extends StatelessWidget {
  const InfoBanner({
    super.key,
    required this.text,
    this.icon = Icons.info_outline,
  });

  final String text;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16.0),
      decoration: const BoxDecoration(
        color: AppColors.paleSlateTint,
        borderRadius: AppRadius.radius12,
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 20.0, color: AppColors.espresso),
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
