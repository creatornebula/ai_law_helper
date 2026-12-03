import 'package:flutter/material.dart';

import '../config/api_config.dart';
import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_typography.dart';
import 'send_button.dart';

/// Composer widget adhering to Section 7 of the design specification.
///
/// Features:
/// - Multiline input (1 to 6 lines, 16sp font).
/// - Outline-strong border expanding to 2px Espresso ring on focus.
/// - Soft shadow (blur 12, y-offset 2, Espresso 8%).
/// - SendButton at trailing end, bottom-aligned.
/// - Character limit of 1000 chars, with counter displayed only near the limit (>= 900).
class Composer extends StatefulWidget {
  const Composer({
    super.key,
    required this.controller,
    required this.onSend,
    this.isLoading = false,
  });

  final TextEditingController controller;
  final ValueChanged<String> onSend;
  final bool isLoading;

  @override
  State<Composer> createState() => _ComposerState();
}

class _ComposerState extends State<Composer> {
  final FocusNode _focusNode = FocusNode();
  bool _isFocused = false;
  int _charCount = 0;

  @override
  void initState() {
    super.initState();
    _charCount = widget.controller.text.trim().length;
    widget.controller.addListener(_onTextChanged);
    _focusNode.addListener(_onFocusChanged);
  }

  void _onTextChanged() {
    final count = widget.controller.text.trim().length;
    if (count != _charCount) {
      setState(() => _charCount = count);
    }
  }

  void _onFocusChanged() {
    setState(() => _isFocused = _focusNode.hasFocus);
  }

  @override
  void dispose() {
    widget.controller.removeListener(_onTextChanged);
    _focusNode.removeListener(_onFocusChanged);
    _focusNode.dispose();
    super.dispose();
  }

  void _submit() {
    final text = widget.controller.text.trim();
    if (text.isNotEmpty && !widget.isLoading) {
      widget.onSend(text);
    }
  }

  @override
  Widget build(BuildContext context) {
    final hasContent = _charCount > 0 && !widget.isLoading;
    final showCounter = _charCount >= (ApiConfig.maxQuestionLength - 100);

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        if (showCounter)
          Padding(
            padding: const EdgeInsets.only(right: 16.0, bottom: 4.0),
            child: Text(
              '$_charCount / ${ApiConfig.maxQuestionLength}',
              style: AppTypography.bodySmallSecondary.copyWith(
                color: _charCount > ApiConfig.maxQuestionLength
                    ? AppColors.error
                    : AppColors.textSecondary,
              ),
            ),
          ),
        Container(
          padding: const EdgeInsets.all(12.0),
          decoration: BoxDecoration(
            color: AppColors.surface,
            borderRadius: AppRadius.radius24,
            border: Border.all(
              color: _isFocused ? AppColors.espresso : AppColors.outlineStrong,
              width: _isFocused ? 2.0 : 1.0,
            ),
            boxShadow: const [
              BoxShadow(
                color: AppColors.shadow,
                blurRadius: 12.0,
                offset: Offset(0, 2),
              ),
            ],
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(
                child: TextField(
                  controller: widget.controller,
                  focusNode: _focusNode,
                  minLines: 1,
                  maxLines: 6,
                  maxLength: ApiConfig.maxQuestionLength,
                  buildCounter: (
                    context, {
                    required currentLength,
                    required isFocused,
                    maxLength,
                  }) => null,
                  style: AppTypography.bodyLarge.copyWith(fontSize: 16.0),
                  textInputAction: TextInputAction.newline,
                  decoration: const InputDecoration(
                    hintText: 'Ask a question about Indian law…',
                    hintStyle: TextStyle(
                      color: AppColors.textSecondary,
                      fontSize: 16.0,
                    ),
                    border: InputBorder.none,
                    isDense: true,
                    contentPadding: EdgeInsets.symmetric(
                      horizontal: 8.0,
                      vertical: 6.0,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8.0),
              SendButton(
                onPressed: hasContent ? _submit : null,
                isLoading: widget.isLoading,
              ),
            ],
          ),
        ),
      ],
    );
  }
}
