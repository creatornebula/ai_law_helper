import 'package:flutter/material.dart';

import '../theme/app_colors.dart';

/// SendButton: 48 dp circle, Toasted Almond fill, Espresso arrow_upward icon.
///
/// Disabled: Pale Slate tint fill with Espresso at 45% icon.
/// In flight: 20 dp Espresso CircularProgressIndicator.
class SendButton extends StatelessWidget {
  const SendButton({
    super.key,
    required this.onPressed,
    this.isLoading = false,
  });

  final VoidCallback? onPressed;
  final bool isLoading;

  @override
  Widget build(BuildContext context) {
    final isEnabled = onPressed != null && !isLoading;

    return Semantics(
      button: true,
      label: isLoading ? 'Sending question' : 'Send question',
      child: Tooltip(
        message: 'Send question',
        child: SizedBox(
          width: 48.0,
          height: 48.0,
          child: Material(
            shape: const CircleBorder(),
            color: isEnabled
                ? AppColors.toastedAlmond
                : AppColors.paleSlateTint,
            child: InkWell(
              customBorder: const CircleBorder(),
              onTap: isEnabled ? onPressed : null,
              child: Center(
                child: isLoading
                    ? const SizedBox(
                        width: 20.0,
                        height: 20.0,
                        child: CircularProgressIndicator(
                          strokeWidth: 2.0,
                          valueColor: AlwaysStoppedAnimation<Color>(
                            AppColors.espresso,
                          ),
                        ),
                      )
                    : Icon(
                        Icons.arrow_upward,
                        size: 24.0,
                        color: isEnabled
                            ? AppColors.espresso
                            : AppColors.textDisabled,
                      ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
