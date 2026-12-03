import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../theme/app_radius.dart';
import '../theme/app_spacing.dart';
import '../theme/app_typography.dart';

/// LoadingPanel: Container shaped like an AssistantAnswerPanel with 3 placeholder lines
/// and a gentle opacity pulse (1.2s). Static if reduced-motion is requested.
class LoadingPanel extends StatefulWidget {
  const LoadingPanel({super.key});

  @override
  State<LoadingPanel> createState() => _LoadingPanelState();
}

class _LoadingPanelState extends State<LoadingPanel>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final Animation<double> _animation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    );

    _animation = Tween<double>(
      begin: 0.4,
      end: 1.0,
    ).animate(CurvedAnimation(parent: _controller, curve: Curves.easeInOut));
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.of(context).disableAnimations) {
      _controller.stop();
    } else if (!_controller.isAnimating) {
      _controller.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final disableAnimations = MediaQuery.of(context).disableAnimations;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(AppSpacing.s16),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: AppRadius.radius16,
        border: Border.all(color: AppColors.dividerSubtle, width: 1.0),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Top row: balance icon and brand name
          const Row(
            children: [
              Icon(Icons.balance, size: 20.0, color: AppColors.espresso),
              SizedBox(width: 8.0),
              Text('AI Law Helper', style: AppTypography.labelSmall),
            ],
          ),
          const SizedBox(height: AppSpacing.s16),

          // Three placeholder lines with opacity pulse
          AnimatedBuilder(
            animation: _animation,
            builder: (context, child) {
              final opacity = disableAnimations ? 0.7 : _animation.value;

              return Opacity(
                opacity: opacity,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _buildPlaceholderLine(fraction: 1.0),
                    const SizedBox(height: 8.0),
                    _buildPlaceholderLine(fraction: 0.90),
                    const SizedBox(height: 8.0),
                    _buildPlaceholderLine(fraction: 0.60),
                  ],
                ),
              );
            },
          ),

          const SizedBox(height: AppSpacing.s16),
          Text(
            'Reviewing your question…',
            style: AppTypography.bodySmallSecondary,
          ),
        ],
      ),
    );
  }

  Widget _buildPlaceholderLine({required double fraction}) {
    return FractionallySizedBox(
      widthFactor: fraction,
      child: Container(
        height: 14.0,
        decoration: const BoxDecoration(
          color: AppColors.paleSlateTint,
          borderRadius: BorderRadius.all(Radius.circular(4.0)),
        ),
      ),
    );
  }
}
