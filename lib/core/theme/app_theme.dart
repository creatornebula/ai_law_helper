import 'package:flutter/material.dart';

import 'app_colors.dart';
import 'app_radius.dart';
import 'app_typography.dart';

/// AppTheme builds the Light ThemeData for AI Law Helper.
///
/// Features:
/// - Material 3 enabled.
/// - Surface tint disabled (keeps surfaces crisp and editorial).
/// - Level 0 elevation default.
/// - Full compliance with brand palette and WCAG AA contrast rules.
class AppTheme {
  AppTheme._();

  static ThemeData get lightTheme {
    final colorScheme = const ColorScheme(
      brightness: Brightness.light,
      primary: AppColors.espresso,
      onPrimary: AppColors.canvas,
      secondary: AppColors.paleSlate,
      onSecondary: AppColors.espresso,
      tertiary: AppColors.toastedAlmond,
      onTertiary: AppColors.espresso,
      error: AppColors.error,
      onError: AppColors.onError,
      surface: AppColors.surface,
      onSurface: AppColors.espresso,
      outline: AppColors.outlineStrong,
      outlineVariant: AppColors.dividerSubtle,
      shadow: AppColors.shadow,
      surfaceTint: Colors.transparent,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: AppColors.canvas,
      canvasColor: AppColors.canvas,
      textTheme: AppTypography.textTheme,
      dividerColor: AppColors.dividerSubtle,
      // AppBar: 56 dp, canvas fill, no elevation, no surface tint
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.canvas,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        iconTheme: IconThemeData(color: AppColors.espresso, size: 24),
        titleTextStyle: AppTypography.headlineMedium,
        toolbarHeight: 56.0,
      ),
      // NavigationBar: 80 dp, labels always visible, Pale Slate pill
      navigationBarTheme: NavigationBarThemeData(
        height: 80.0,
        backgroundColor: AppColors.canvas,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        indicatorColor: AppColors.paleSlate,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return AppTypography.labelSmall.copyWith(color: AppColors.espresso);
          }
          return AppTypography.labelSmall.copyWith(
            color: AppColors.textUnselectedNav,
          );
        }),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return const IconThemeData(color: AppColors.espresso, size: 24);
          }
          return const IconThemeData(
            color: AppColors.textUnselectedNav,
            size: 24,
          );
        }),
      ),
      // NavigationRail: labels always visible, Pale Slate pill
      navigationRailTheme: NavigationRailThemeData(
        backgroundColor: AppColors.canvas,
        indicatorColor: AppColors.paleSlate,
        elevation: 0,
        labelType: NavigationRailLabelType.all,
        selectedLabelTextStyle: AppTypography.labelSmall.copyWith(
          color: AppColors.espresso,
        ),
        unselectedLabelTextStyle: AppTypography.labelSmall.copyWith(
          color: AppColors.textUnselectedNav,
        ),
        selectedIconTheme: const IconThemeData(
          color: AppColors.espresso,
          size: 24,
        ),
        unselectedIconTheme: const IconThemeData(
          color: AppColors.textUnselectedNav,
          size: 24,
        ),
      ),
      // Card theme: level 0 elevation with 1px subtle border
      cardTheme: const CardThemeData(
        color: AppColors.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: AppRadius.radius16,
          side: BorderSide(color: AppColors.dividerSubtle, width: 1.0),
        ),
      ),
      // Dialog theme
      dialogTheme: const DialogThemeData(
        backgroundColor: AppColors.surface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        shape: RoundedRectangleBorder(borderRadius: AppRadius.radius24),
        titleTextStyle: AppTypography.titleMedium,
        contentTextStyle: AppTypography.bodyMedium,
      ),
      // BottomSheet theme
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: AppColors.surface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        shape: RoundedRectangleBorder(borderRadius: AppRadius.bottomSheet),
      ),
      // SegmentedButton theme
      segmentedButtonTheme: SegmentedButtonThemeData(
        style: ButtonStyle(
          backgroundColor: WidgetStateProperty.resolveWith((states) {
            if (states.contains(WidgetState.selected)) {
              return AppColors.paleSlate;
            }
            return Colors.transparent;
          }),
          foregroundColor: WidgetStateProperty.resolveWith((states) {
            return AppColors.espresso;
          }),
          side: WidgetStateProperty.resolveWith((states) {
            return const BorderSide(color: AppColors.outlineStrong, width: 1.0);
          }),
          textStyle: WidgetStateProperty.all(AppTypography.labelLarge),
          shape: WidgetStateProperty.all(
            const RoundedRectangleBorder(borderRadius: AppRadius.radius12),
          ),
        ),
      ),
      // Snackbar theme: floating, radius 12, shadow
      snackBarTheme: const SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: AppRadius.radius12),
        backgroundColor: AppColors.espresso,
        contentTextStyle: TextStyle(
          color: AppColors.canvas,
          fontSize: 14.0,
          fontWeight: FontWeight.w400,
        ),
      ),
    );
  }

  static ThemeData get darkTheme {
    const colorScheme = ColorScheme(
      brightness: Brightness.dark,
      primary: AppColors.vanillaCustard,
      onPrimary: AppColors.espresso,
      secondary: AppColors.paleSlate,
      onSecondary: AppColors.espresso,
      tertiary: AppColors.toastedAlmond,
      onTertiary: AppColors.espresso,
      error: AppColors.error,
      onError: AppColors.onError,
      surface: AppColors.darkSurface,
      onSurface: AppColors.darkTextPrimary,
      outline: AppColors.darkOutline,
      outlineVariant: AppColors.darkDivider,
      shadow: AppColors.shadow,
      surfaceTint: Colors.transparent,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: AppColors.darkCanvas,
      canvasColor: AppColors.darkCanvas,
      dividerColor: AppColors.darkDivider,
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.darkCanvas,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        iconTheme: IconThemeData(color: AppColors.darkTextPrimary, size: 24),
        titleTextStyle: TextStyle(
          fontSize: 22.0,
          fontWeight: FontWeight.w600,
          color: AppColors.darkTextPrimary,
        ),
        toolbarHeight: 56.0,
      ),
      navigationBarTheme: NavigationBarThemeData(
        height: 80.0,
        backgroundColor: AppColors.darkCanvas,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        indicatorColor: AppColors.paleSlate,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return AppTypography.labelSmall.copyWith(
              color: AppColors.darkTextPrimary,
            );
          }
          return AppTypography.labelSmall.copyWith(
            color: AppColors.darkTextSecondary,
          );
        }),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return const IconThemeData(color: AppColors.espresso, size: 24);
          }
          return const IconThemeData(
            color: AppColors.darkTextSecondary,
            size: 24,
          );
        }),
      ),
      cardTheme: const CardThemeData(
        color: AppColors.darkSurface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: AppRadius.radius16,
          side: BorderSide(color: AppColors.darkDivider, width: 1.0),
        ),
      ),
    );
  }
}
