import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_typography.dart';

/// PrimaryButton: Espresso fill, canvas-color text, height 52, radius 12.
/// Optional trailing icon.
///
/// Disabled: Pale Slate tint fill with Espresso at 45% text.
/// Focus: 2 px Espresso ring.
class PrimaryButton extends StatefulWidget {
  const PrimaryButton({
    super.key,
    required this.label,
    this.onPressed,
    this.trailingIcon,
    this.isFullWidth = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final IconData? trailingIcon;
  final bool isFullWidth;

  @override
  State<PrimaryButton> createState() => _PrimaryButtonState();
}

class _PrimaryButtonState extends State<PrimaryButton> {
  bool _isFocused = false;

  @override
  Widget build(BuildContext context) {
    final isEnabled = widget.onPressed != null;

    final button = Focus(
      onFocusChange: (focused) => setState(() => _isFocused = focused),
      child: Container(
        height: 52.0,
        decoration: BoxDecoration(
          borderRadius: AppRadius.radius12,
          border: _isFocused
              ? Border.all(color: AppColors.espresso, width: 2.0)
              : null,
        ),
        padding: _isFocused ? const EdgeInsets.all(2.0) : EdgeInsets.zero,
        child: FilledButton(
          onPressed: widget.onPressed,
          style: ButtonStyle(
            minimumSize: WidgetStateProperty.all(const Size(48.0, 52.0)),
            backgroundColor: WidgetStateProperty.resolveWith((states) {
              if (states.contains(WidgetState.disabled)) {
                return AppColors.paleSlateTint;
              }
              if (states.contains(WidgetState.pressed)) {
                return const Color(0xFF6A3B39); // Espresso slightly lightened
              }
              return AppColors.espresso;
            }),
            foregroundColor: WidgetStateProperty.resolveWith((states) {
              if (states.contains(WidgetState.disabled)) {
                return AppColors.textDisabled;
              }
              return AppColors.canvas;
            }),
            elevation: WidgetStateProperty.all(0),
            shape: WidgetStateProperty.all(
              const RoundedRectangleBorder(borderRadius: AppRadius.radius12),
            ),
            textStyle: WidgetStateProperty.all(AppTypography.labelLarge),
            padding: WidgetStateProperty.all(
              const EdgeInsets.symmetric(horizontal: 20.0),
            ),
          ),
          child: Row(
            mainAxisSize: widget.isFullWidth
                ? MainAxisSize.max
                : MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Flexible(
                child: Text(
                  widget.label,
                  overflow: TextOverflow.ellipsis,
                  style: AppTypography.labelLarge.copyWith(
                    color: isEnabled
                        ? AppColors.canvas
                        : AppColors.textDisabled,
                  ),
                ),
              ),
              if (widget.trailingIcon != null) ...[
                const SizedBox(width: 8.0),
                Icon(
                  widget.trailingIcon,
                  size: 20.0,
                  color: isEnabled ? AppColors.canvas : AppColors.textDisabled,
                ),
              ],
            ],
          ),
        ),
      ),
    );

    if (widget.isFullWidth) {
      return SizedBox(width: double.infinity, child: button);
    }
    return button;
  }
}
