import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ai_law_helper/app.dart';

void main() {
  testWidgets('App smoke test: loads Home screen and wordmark', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(const AiLawHelperApp());

    expect(find.text('AI Law Helper'), findsOneWidget);
    expect(find.byIcon(Icons.balance), findsOneWidget);
    expect(
      find.text('Understand the law. Make informed decisions.'),
      findsOneWidget,
    );
  });
}
