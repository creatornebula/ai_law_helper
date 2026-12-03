import 'package:flutter/material.dart';

/// Corner radiuses specified in Section 5 of design specification.
class AppRadius {
  AppRadius._();

  static const double r8 = 8.0;
  static const double r12 = 12.0;
  static const double r16 = 16.0;
  static const double r24 = 24.0;
  static const double pill = 999.0;

  static const BorderRadius radius8 = BorderRadius.all(Radius.circular(r8));
  static const BorderRadius radius12 = BorderRadius.all(Radius.circular(r12));
  static const BorderRadius radius16 = BorderRadius.all(Radius.circular(r16));
  static const BorderRadius radius24 = BorderRadius.all(Radius.circular(r24));
  static const BorderRadius radiusPill = BorderRadius.all(
    Radius.circular(pill),
  );

  /// Message bubble radius: 16 on all corners except bottom-right is 4.
  static const BorderRadius userBubble = BorderRadius.only(
    topLeft: Radius.circular(r16),
    topRight: Radius.circular(r16),
    bottomLeft: Radius.circular(r16),
    bottomRight: Radius.circular(4.0),
  );

  /// Bottom sheet radius: top corners 24.
  static const BorderRadius bottomSheet = BorderRadius.only(
    topLeft: Radius.circular(r24),
    topRight: Radius.circular(r24),
  );
}
