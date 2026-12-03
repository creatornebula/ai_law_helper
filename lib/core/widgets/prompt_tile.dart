import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_typography.dart';

/// PromptTile: Full-width tappable row with surface fill, 1 px outline-strong border,
/// radius 12, 16 padding, bodyMedium text (up to 3 lines), trailing arrow_forward (20).
///
/// Pressed or selected: Vanilla Custard fill with a 1.5 px Espresso border.
class PromptTile extends StatefulWidget {
  const PromptTile({
    super.key,
    required this.prompt,
    required this.onTap,
    this.isSelected = false,
  });

  final String prompt;
  final VoidCallback onTap;
  final bool isSelected;

  @override
  State<PromptTile> createState() => _PromptTileState();
}

class _PromptTileState extends State<PromptTile> {
  bool _isHoveredOrPressed = false;

  @override
  Widget build(BuildContext context) {
    final active = widget.isSelected || _isHoveredOrPressed;

    return Semantics(
      button: true,
      label: widget.prompt,
      child: Material(
        color: active ? AppColors.vanillaCustard : AppColors.surface,
        borderRadius: AppRadius.radius12,
        child: InkWell(
          borderRadius: AppRadius.radius12,
          onTap: widget.onTap,
          onHighlightChanged: (value) {
            setState(() => _isHoveredOrPressed = value);
          },
          child: Container(
            padding: const EdgeInsets.all(16.0),
            decoration: BoxDecoration(
              borderRadius: AppRadius.radius12,
              border: Border.all(
                color: active ? AppColors.espresso : AppColors.outlineStrong,
                width: active ? 1.5 : 1.0,
              ),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                Expanded(
                  child: Text(
                    widget.prompt,
                    style: AppTypography.bodyMedium,
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                const SizedBox(width: 12.0),
                const Icon(
                  Icons.arrow_forward,
                  size: 20.0,
                  color: AppColors.espresso,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
