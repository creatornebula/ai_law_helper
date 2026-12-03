import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ai_law_helper/core/theme/app_colors.dart';

/// Calculates the relative luminance of a Color according to WCAG 2.1 specification.
double relativeLuminance(Color color) {
  double linearize(double channel) {
    return channel <= 0.04045
        ? channel / 12.92
        : pow((channel + 0.055) / 1.055, 2.4).toDouble();
  }

  final double r = linearize(color.r);
  final double g = linearize(color.g);
  final double b = linearize(color.b);

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/// Calculates the contrast ratio between two colors according to WCAG 2.1.
double contrastRatio(Color foreground, Color background) {
  final double l1 = relativeLuminance(foreground);
  final double l2 = relativeLuminance(background);
  final double lighter = max(l1, l2);
  final double darker = min(l1, l2);

  return (lighter + 0.05) / (darker + 0.05);
}

void main() {
  group('WCAG AA Contrast Rules Verification', () {
    test('Espresso on canvas meets AA (minimum 4.5:1, specified ~12:1)', () {
      final ratio = contrastRatio(AppColors.espresso, AppColors.canvas);
      expect(ratio, greaterThanOrEqualTo(4.5));
      expect(ratio, inInclusiveRange(10.0, 13.0));
    });

    test(
      'Espresso on surface (white) meets AA (minimum 4.5:1, specified ~12:1)',
      () {
        final ratio = contrastRatio(AppColors.espresso, AppColors.surface);
        expect(ratio, greaterThanOrEqualTo(4.5));
        expect(ratio, inInclusiveRange(11.0, 13.0));
      },
    );

    test(
      'Espresso on Pale Slate meets AA (minimum 4.5:1, specified ~6.7:1)',
      () {
        final ratio = contrastRatio(AppColors.espresso, AppColors.paleSlate);
        expect(ratio, greaterThanOrEqualTo(4.5));
        expect(ratio, inInclusiveRange(6.0, 7.5));
      },
    );

    test(
      'Espresso on Light Green meets AA (minimum 4.5:1, specified ~8:1)',
      () {
        final ratio = contrastRatio(AppColors.espresso, AppColors.lightGreen);
        expect(ratio, greaterThanOrEqualTo(4.5));
        expect(ratio, inInclusiveRange(7.5, 9.0));
      },
    );

    test(
      'Espresso on Vanilla Custard meets AA (minimum 4.5:1, specified ~10:1)',
      () {
        final ratio = contrastRatio(
          AppColors.espresso,
          AppColors.vanillaCustard,
        );
        expect(ratio, greaterThanOrEqualTo(4.5));
        expect(ratio, inInclusiveRange(9.5, 11.5));
      },
    );

    test(
      'Espresso on Toasted Almond meets AA (minimum 4.5:1, specified ~4.7:1)',
      () {
        final ratio = contrastRatio(
          AppColors.espresso,
          AppColors.toastedAlmond,
        );
        expect(ratio, greaterThanOrEqualTo(4.5));
        expect(ratio, inInclusiveRange(4.5, 5.0));
      },
    );

    test('Canvas on Espresso meets AA for primary button text (minimum 4.5:1, specified ~11:1)', () {
      final ratio = contrastRatio(AppColors.canvas, AppColors.espresso);
      expect(ratio, greaterThanOrEqualTo(4.5));
      expect(ratio, inInclusiveRange(10.0, 13.0));
    });

    test('White on Toasted Almond fails AA (confirming specification rule to never use white)', () {
      final ratio = contrastRatio(Colors.white, AppColors.toastedAlmond);
      expect(
        ratio,
        lessThan(4.5),
      ); // Fails AA, exactly as noted in specification (~2.6:1)
    });

    test('Outline Strong meets 3:1 UI boundary requirement against canvas', () {
      final ratio = contrastRatio(AppColors.outlineStrong, AppColors.canvas);
      expect(ratio, greaterThanOrEqualTo(3.0));
    });

    test(
      'Outline Strong meets 3:1 UI boundary requirement against surface',
      () {
        final ratio = contrastRatio(AppColors.outlineStrong, AppColors.surface);
        expect(ratio, greaterThanOrEqualTo(3.0));
      },
    );

    test('Error on surface (white) meets AA (minimum 4.5:1)', () {
      final ratio = contrastRatio(AppColors.error, AppColors.surface);
      expect(ratio, greaterThanOrEqualTo(4.5));
    });

    test('White on Error meets AA (minimum 4.5:1)', () {
      final ratio = contrastRatio(AppColors.onError, AppColors.error);
      expect(ratio, greaterThanOrEqualTo(4.5));
    });

    test(
      'Secondary text blended over canvas meets AA normal text (minimum 4.5:1)',
      () {
        final effectiveSecondary = Color.alphaBlend(
          AppColors.textSecondary,
          AppColors.canvas,
        );
        final ratio = contrastRatio(effectiveSecondary, AppColors.canvas);
        expect(ratio, greaterThanOrEqualTo(4.5));
      },
    );

    test('Unselected nav color (Espresso 70%) meets 3:1 against canvas', () {
      final effectiveUnselected = Color.alphaBlend(
        AppColors.textUnselectedNav,
        AppColors.canvas,
      );
      final ratio = contrastRatio(effectiveUnselected, AppColors.canvas);
      expect(ratio, greaterThanOrEqualTo(3.0));
    });
  });
}
