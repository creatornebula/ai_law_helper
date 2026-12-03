import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ai_law_helper/app.dart';

void main() {
  group('AppShell and Navigation Tests', () {
    testWidgets(
      'Compact layout shows NavigationBar with Home, Ask AI, Library, and Settings',
      (tester) async {
        tester.view.physicalSize = const Size(400, 800);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(() => tester.view.resetPhysicalSize());

        await tester.pumpWidget(const AiLawHelperApp());

        expect(find.byType(NavigationBar), findsOneWidget);
        expect(find.byType(NavigationRail), findsNothing);

        // All 4 destinations exist
        expect(find.text('Home'), findsOneWidget);
        expect(find.text('Ask AI'), findsOneWidget);
        expect(find.text('Library'), findsOneWidget);
        expect(find.text('Settings'), findsOneWidget);

        // Initially on Home screen
        expect(
          find.text('Understand the law. Make informed decisions.'),
          findsOneWidget,
        );

        // Tap "Ask a legal question" hero button -> switches to Ask AI tab
        await tester.tap(find.text('Ask a legal question'));
        await tester.pumpAndSettle();
        expect(find.text('Ask about Indian law'), findsOneWidget);

        // Switch to Library tab
        await tester.tap(find.text('Library'));
        await tester.pumpAndSettle();
        expect(find.text('Saved'), findsOneWidget);
        expect(find.text('History'), findsOneWidget);
        expect(find.text('No saved answers'), findsOneWidget);

        // Switch to Settings tab
        await tester.tap(find.text('Settings'));
        await tester.pumpAndSettle();

        // Settings screen content is displayed
        expect(find.text('APPEARANCE'), findsOneWidget);
        expect(find.text('DATA AND PRIVACY'), findsOneWidget);
        expect(find.text('CONNECTION STATUS'), findsOneWidget);
        expect(find.text('ABOUT'), findsOneWidget);
        expect(find.text('1.0.0 (BNS Edition)'), findsOneWidget);
        expect(find.text('DISCLAIMER'), findsOneWidget);
        expect(
          find.textContaining(
            'AI-generated legal explanations may be incomplete or inaccurate',
          ),
          findsOneWidget,
        );

        // Switch back to Home
        await tester.tap(find.text('Home'));
        await tester.pumpAndSettle();

        // Tap a "Try asking" tile on Home -> switches to Ask AI with prompt prefilled
        await tester.tap(find.text('What is theft under BNS Section 303?'));
        await tester.pumpAndSettle();
        expect(find.text('Ask about Indian law'), findsOneWidget);
        final textField = tester.widget<TextField>(find.byType(TextField));
        expect(
          textField.controller?.text,
          equals('What is theft under BNS Section 303?'),
        );
      },
    );

    testWidgets('Wide layout (>= 840 dp) shows NavigationRail', (tester) async {
      tester.view.physicalSize = const Size(900, 800);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(const AiLawHelperApp());

      expect(find.byType(NavigationRail), findsOneWidget);
      expect(find.byType(NavigationBar), findsNothing);
    });
  });
}
