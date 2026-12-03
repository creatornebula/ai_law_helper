import 'package:flutter/material.dart';

import 'app_colors.dart';

/// Typography hierarchy specified in Section 4 of design specification.
/// System fonts only. All sizes scale with the system text scaler.
class AppTypography {
  AppTypography._();

  static const TextStyle displayLarge = TextStyle(
    fontSize: 28.0,
    height: 36.0 / 28.0,
    fontWeight: FontWeight.w700,
    color: AppColors.textPrimary,
  );

  static const TextStyle headlineMedium = TextStyle(
    fontSize: 22.0,
    height: 28.0 / 22.0,
    fontWeight: FontWeight.w600,
    color: AppColors.textPrimary,
  );

  static const TextStyle titleMedium = TextStyle(
    fontSize: 18.0,
    height: 24.0 / 18.0,
    fontWeight: FontWeight.w600,
    color: AppColors.textPrimary,
  );

  static const TextStyle titleSmall = TextStyle(
    fontSize: 16.0,
    height: 22.0 / 16.0,
    fontWeight: FontWeight.w600,
    color: AppColors.textPrimary,
  );

  static const TextStyle bodyLarge = TextStyle(
    fontSize: 16.0,
    height: 26.0 / 16.0, // 1.6 line height for calm legal reading
    fontWeight: FontWeight.w400,
    color: AppColors.textPrimary,
  );

  static const TextStyle bodyMedium = TextStyle(
    fontSize: 14.0,
    height: 22.0 / 14.0,
    fontWeight: FontWeight.w400,
    color: AppColors.textPrimary,
  );

  static const TextStyle bodySmall = TextStyle(
    fontSize: 13.0,
    height: 19.0 / 13.0,
    fontWeight: FontWeight.w400,
    color: AppColors.textPrimary,
  );

  static const TextStyle labelLarge = TextStyle(
    fontSize: 15.0,
    height: 20.0 / 15.0,
    fontWeight: FontWeight.w600,
    color: AppColors.textPrimary,
  );

  static const TextStyle labelSmall = TextStyle(
    fontSize: 12.0,
    height: 16.0 / 12.0,
    fontWeight: FontWeight.w600,
    letterSpacing: 0.4,
    color: AppColors.textPrimary,
  );

  /// Secondary-colored variants for captions, overlines, dates, subtitles.
  static final TextStyle bodyLargeSecondary = bodyLarge.copyWith(
    color: AppColors.textSecondary,
  );

  static final TextStyle bodyMediumSecondary = bodyMedium.copyWith(
    color: AppColors.textSecondary,
  );

  static final TextStyle bodySmallSecondary = bodySmall.copyWith(
    color: AppColors.textSecondary,
  );

  static final TextStyle labelSmallSecondary = labelSmall.copyWith(
    color: AppColors.textSecondary,
  );

  /// Construct Flutter [TextTheme] adhering to the specification.
  static TextTheme get textTheme => TextTheme(
    displayLarge: displayLarge,
    headlineMedium: headlineMedium,
    titleMedium: titleMedium,
    titleSmall: titleSmall,
    bodyLarge: bodyLarge,
    bodyMedium: bodyMedium,
    bodySmall: bodySmall,
    labelLarge: labelLarge,
    labelSmall: labelSmall,
  );
}
