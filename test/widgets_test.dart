import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ai_law_helper/core/theme/app_colors.dart';
import 'package:ai_law_helper/core/theme/app_theme.dart';
import 'package:ai_law_helper/core/widgets/primary_button.dart';
import 'package:ai_law_helper/core/widgets/secondary_button.dart';
import 'package:ai_law_helper/core/widgets/text_action.dart';
import 'package:ai_law_helper/core/widgets/send_button.dart';
import 'package:ai_law_helper/core/widgets/prompt_tile.dart';
import 'package:ai_law_helper/core/widgets/section_header.dart';
import 'package:ai_law_helper/core/widgets/info_banner.dart';
import 'package:ai_law_helper/core/widgets/warning_banner.dart';
import 'package:ai_law_helper/core/widgets/empty_state.dart';
import 'package:ai_law_helper/core/widgets/error_panel.dart';
import 'package:ai_law_helper/core/widgets/source_card.dart';
import 'package:ai_law_helper/data/models/legal_source.dart';

Widget _wrap(Widget child) {
  return MaterialApp(
    theme: AppTheme.lightTheme,
    home: Scaffold(body: Center(child: child)),
  );
}

void main() {
  group('Core Reusable Widgets', () {
    testWidgets('PrimaryButton renders label and fires callback', (
      tester,
    ) async {
      bool pressed = false;
      await tester.pumpWidget(
        _wrap(
          PrimaryButton(
            label: 'Submit',
            onPressed: () => pressed = true,
            trailingIcon: Icons.arrow_forward,
          ),
        ),
      );

      expect(find.text('Submit'), findsOneWidget);
      expect(find.byIcon(Icons.arrow_forward), findsOneWidget);

      await tester.tap(find.text('Submit'));
      await tester.pump();
      expect(pressed, isTrue);

      final buttonSize = tester.getSize(find.byType(PrimaryButton));
      expect(buttonSize.height, equals(52.0));
    });

    testWidgets('PrimaryButton disabled state prevents tap', (tester) async {
      await tester.pumpWidget(
        _wrap(const PrimaryButton(label: 'Disabled', onPressed: null)),
      );

      final button = tester.widget<FilledButton>(find.byType(FilledButton));
      expect(button.onPressed, isNull);
    });

    testWidgets('SecondaryButton renders with 48 height and fires callback', (
      tester,
    ) async {
      bool pressed = false;
      await tester.pumpWidget(
        _wrap(
          SecondaryButton(label: 'Cancel', onPressed: () => pressed = true),
        ),
      );

      expect(find.text('Cancel'), findsOneWidget);
      await tester.tap(find.text('Cancel'));
      await tester.pump();
      expect(pressed, isTrue);

      final size = tester.getSize(find.byType(SecondaryButton));
      expect(size.height, equals(48.0));
    });

    testWidgets('TextAction renders and has touch target >= 48dp', (
      tester,
    ) async {
      bool pressed = false;
      await tester.pumpWidget(
        _wrap(
          TextAction(
            label: 'See all',
            icon: Icons.chevron_right,
            onPressed: () => pressed = true,
          ),
        ),
      );

      expect(find.text('See all'), findsOneWidget);
      await tester.tap(find.text('See all'));
      await tester.pump();
      expect(pressed, isTrue);

      final size = tester.getSize(find.byType(TextAction));
      expect(size.height, greaterThanOrEqualTo(48.0));
    });

    testWidgets('SendButton active, disabled, and loading states', (
      tester,
    ) async {
      bool sent = false;
      // Active state
      await tester.pumpWidget(_wrap(SendButton(onPressed: () => sent = true)));
      expect(find.byIcon(Icons.arrow_upward), findsOneWidget);
      await tester.tap(find.byType(SendButton));
      await tester.pump();
      expect(sent, isTrue);

      // Disabled state
      await tester.pumpWidget(_wrap(const SendButton(onPressed: null)));
      final material = tester.widget<Material>(
        find.descendant(
          of: find.byType(SendButton),
          matching: find.byType(Material),
        ),
      );
      expect(material.color, equals(AppColors.paleSlateTint));

      // Loading state
      await tester.pumpWidget(
        _wrap(SendButton(onPressed: () {}, isLoading: true)),
      );
      expect(find.byType(CircularProgressIndicator), findsOneWidget);
      expect(find.byIcon(Icons.arrow_upward), findsNothing);
    });

    testWidgets('PromptTile renders prompt, wraps, and responds to taps', (
      tester,
    ) async {
      bool tapped = false;
      await tester.pumpWidget(
        _wrap(
          PromptTile(
            prompt: 'What is theft under BNS Section 303?',
            onTap: () => tapped = true,
          ),
        ),
      );

      expect(find.text('What is theft under BNS Section 303?'), findsOneWidget);
      expect(find.byIcon(Icons.arrow_forward), findsOneWidget);

      await tester.tap(find.byType(PromptTile));
      await tester.pump();
      expect(tapped, isTrue);
    });

    testWidgets('SectionHeader renders title, count badge, and action', (
      tester,
    ) async {
      bool actionPressed = false;
      await tester.pumpWidget(
        _wrap(
          SectionHeader(
            title: 'Retrieved sources',
            count: 3,
            actionLabel: 'Details',
            onActionPressed: () => actionPressed = true,
          ),
        ),
      );

      expect(find.text('Retrieved sources'), findsOneWidget);
      expect(find.text('3'), findsOneWidget);
      expect(find.text('Details'), findsOneWidget);

      await tester.tap(find.text('Details'));
      await tester.pump();
      expect(actionPressed, isTrue);
    });

    testWidgets('InfoBanner renders text and info icon', (tester) async {
      await tester.pumpWidget(
        _wrap(const InfoBanner(text: 'General legal information only.')),
      );

      expect(find.text('General legal information only.'), findsOneWidget);
      expect(find.byIcon(Icons.info_outline), findsOneWidget);
    });

    testWidgets('WarningBanner renders text and warning icon', (tester) async {
      await tester.pumpWidget(
        _wrap(const WarningBanner(text: 'Check latest amendments.')),
      );

      expect(find.text('Check latest amendments.'), findsOneWidget);
      expect(find.byIcon(Icons.warning_amber), findsOneWidget);
    });

    testWidgets('EmptyState renders icon, title, description, and button', (
      tester,
    ) async {
      bool actionTapped = false;
      await tester.pumpWidget(
        _wrap(
          EmptyState(
            icon: Icons.history,
            title: 'No search history',
            message: 'Your past questions will appear here.',
            primaryActionLabel: 'Ask question',
            onPrimaryAction: () => actionTapped = true,
          ),
        ),
      );

      expect(find.byIcon(Icons.history), findsOneWidget);
      expect(find.text('No search history'), findsOneWidget);
      expect(
        find.text('Your past questions will appear here.'),
        findsOneWidget,
      );
      expect(find.text('Ask question'), findsOneWidget);

      await tester.tap(find.text('Ask question'));
      await tester.pump();
      expect(actionTapped, isTrue);
    });

    testWidgets('ErrorPanel renders message, error icon, and retry button', (
      tester,
    ) async {
      bool retried = false;
      await tester.pumpWidget(
        _wrap(
          ErrorPanel(
            message: 'Unable to connect to the legal assistant.',
            onRetry: () => retried = true,
          ),
        ),
      );

      expect(find.byIcon(Icons.error_outline), findsOneWidget);
      expect(
        find.text('Unable to connect to the legal assistant.'),
        findsOneWidget,
      );
      expect(find.text('Try again'), findsOneWidget);

      await tester.tap(find.text('Try again'));
      await tester.pump();
      expect(retried, isTrue);
    });

    // --- Phase E: SourceCard tests ---

    testWidgets(
      'SourceCard header is visible and body is collapsed by default',
      (tester) async {
        const source = LegalSource(
          documentId: 'doc_1',
          title: 'Theft',
          sectionNumber: '303',
          actName: 'BNS 2023',
          text:
              'Whoever, intending to take dishonestly any movable property...',
          verificationStatus: 'verified',
        );

        await tester.pumpWidget(
          _wrap(SizedBox(width: 400, child: SourceCard(source: source))),
        );

        // Header is visible
        expect(find.text('Theft'), findsOneWidget);
        // Excerpt is NOT visible in collapsed state
        expect(
          find.text(
            'Whoever, intending to take dishonestly any movable property...',
          ),
          findsNothing,
        );
      },
    );

    testWidgets('SourceCard expands and collapses on tap', (tester) async {
      const source = LegalSource(
        documentId: 'doc_2',
        title: 'Cheating',
        sectionNumber: '318',
        actName: 'BNS 2023',
        text: 'Whoever, by deceiving any person, fraudulently induces...',
        verificationStatus: 'verified',
      );

      await tester.pumpWidget(
        _wrap(SizedBox(width: 400, child: SourceCard(source: source))),
      );

      // Collapsed — excerpt hidden
      expect(find.textContaining('fraudulently induces'), findsNothing);

      // Tap header to expand
      await tester.tap(find.byType(InkWell).first);
      await tester.pumpAndSettle();

      // Expanded — excerpt is visible
      expect(find.textContaining('fraudulently induces'), findsOneWidget);
      expect(find.text('Copy citation'), findsOneWidget);

      // Tap again to collapse
      await tester.tap(find.byType(InkWell).first);
      await tester.pumpAndSettle();

      expect(find.textContaining('fraudulently induces'), findsNothing);
    });

    testWidgets('SourceCard with very long title wraps without overflow', (
      tester,
    ) async {
      tester.view.physicalSize = const Size(320, 640);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      const source = LegalSource(
        documentId: 'doc_long',
        title: 'Section 303 Subsection (1): Theft — Dishonest removal of movable property from the possession of another person without that person\'s consent',
        actName: 'Bharatiya Nyaya Sanhita, 2023',
        text: 'Long provision text.',
        verificationStatus: 'verified',
      );

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: SizedBox(width: 320, child: SourceCard(source: source)),
          ),
        ),
      );

      expect(tester.takeException(), isNull);
    });
  });
}
