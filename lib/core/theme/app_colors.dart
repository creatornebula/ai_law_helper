import 'package:flutter/material.dart';

/// Brand palette and derived tokens for AI Law Helper.
///
/// Palette concept: Calm, warm, editorial legal-tech.
/// Exactly five brand colors are defined, plus derived accessible tokens.
class AppColors {
  AppColors._();

  // --- 1. Five Brand Colors (Supplied specification) ---

  /// Espresso: Primary brand color (#522B29).
  /// Role: Wordmark, text, filled primary buttons, selected nav icon,
  /// focus ring, user message bubble.
  static const Color espresso = Color(0xFF522B29);

  /// Pale Slate: Secondary brand color (#B9C0DA).
  /// Role: Nav indicator, badges, step numbers, source-card header tint,
  /// info banners, segmented-control selection.
  static const Color paleSlate = Color(0xFFB9C0DA);

  /// Toasted Almond: Single emphasis accent (#E08E45).
  /// Role: The Send button only, plus warning banners.
  static const Color toastedAlmond = Color(0xFFE08E45);

  /// Vanilla Custard: Highlight surface (#F2F3AE).
  /// Role: Home hero panel, selected prompt tile, source excerpt block.
  static const Color vanillaCustard = Color(0xFFF2F3AE);

  /// Light Green: Success feedback only (#B9E28C).
  /// Role: "Copied" and "Saved" snackbars. Never used for unearned authority.
  static const Color lightGreen = Color(0xFFB9E28C);

  // --- 2. Derived Tokens ---

  /// Canvas: Screen background (#FBFBE7), a light tint of Vanilla Custard.
  static const Color canvas = Color(0xFFFBFBE7);

  /// Surface: Cards, answer panels, composer (#FFFFFF).
  static const Color surface = Color(0xFFFFFFFF);

  /// Text Primary: Espresso (#522B29). Meets >11:1 against canvas.
  static const Color textPrimary = espresso;

  /// Text Secondary: Espresso at ~72% opacity over canvas (meets >5:1).
  static const Color textSecondary = Color(0xB8522B29);

  /// Disabled Text: Espresso at 45% opacity.
  static const Color textDisabled = Color(0x73522B29);

  /// Unselected navigation icon and label: Espresso at 70% opacity (meets >3:1).
  static const Color textUnselectedNav = Color(0xB3522B29);

  /// Outline Strong: (#7A84AE).
  /// Meets >3:1 against both canvas and surface for control boundaries.
  static const Color outlineStrong = Color(0xFF7A84AE);

  /// Divider & subtle border: Pale Slate at 50% opacity.
  static const Color dividerSubtle = Color(0x80B9C0DA);

  /// Pale Slate Tint: Pale Slate at ~35% blended over canvas.
  /// Used for banners, card headers, disabled button fills.
  static const Color paleSlateTint = Color(0xFFE4E6E2);

  /// Toasted Almond Tint: Toasted Almond at ~25% blended over canvas.
  /// Used for warning banners.
  static const Color toastedAlmondTint = Color(0xFFF4E3BE);

  /// Error: Deliberate addition (#B42318).
  static const Color error = Color(0xFFB42318);

  /// On Error: White (#FFFFFF).
  static const Color onError = Color(0xFFFFFFFF);

  /// Soft shadow for composer, dialogs, bottom sheets, snackbars:
  /// Espresso at 8% opacity.
  static const Color shadow = Color(0x14522B29);

  // --- 3. Derived Dark Theme Tokens (Phase D) ---

  /// Deepened Espresso background (#1F100F).
  static const Color darkCanvas = Color(0xFF1F100F);

  /// Deepened Espresso surface (#2E1817).
  static const Color darkSurface = Color(0xFF2E1817);

  /// Dark mode primary text: Vanilla Custard tint (#FBFBE7). Meets >17:1 against darkCanvas.
  static const Color darkTextPrimary = Color(0xFFFBFBE7);

  /// Dark mode secondary text: Pale Slate (#B9C0DA). Meets >10:1 against darkCanvas.
  static const Color darkTextSecondary = Color(0xFFB9C0DA);

  /// Dark mode outline: Pale Slate accent (#7A84AE). Meets >4:1.
  static const Color darkOutline = Color(0xFF7A84AE);

  /// Dark mode divider: Pale Slate at 30% opacity.
  static const Color darkDivider = Color(0x4DB9C0DA);
}
