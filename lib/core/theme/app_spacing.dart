/// Spacing scale for AI Law Helper.
///
/// Permitted scale values: 4, 8, 12, 16, 24, 32, 48.
class AppSpacing {
  AppSpacing._();

  static const double s4 = 4.0;
  static const double s8 = 8.0;
  static const double s12 = 12.0;
  static const double s16 = 16.0;
  static const double s24 = 24.0;
  static const double s32 = 32.0;
  static const double s48 = 48.0;

  /// Gutter: 16 on compact screens (< 600 dp), 24 on medium and expanded (>= 600 dp).
  static double gutter(double width) => width >= 600 ? s24 : s16;

  /// Max content widths for responsive layouts.
  static const double maxContentWidthMedium = 680.0;
  static const double maxChatContentWidthExpanded = 720.0;
  static const double maxContentWidthExpanded = 960.0;
}
