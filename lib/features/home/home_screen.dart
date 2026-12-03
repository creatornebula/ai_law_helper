import 'package:flutter/material.dart';

import '../../core/storage/local_storage_service.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_radius.dart';
import '../../core/theme/app_spacing.dart';
import '../../core/theme/app_typography.dart';
import '../../core/utils/date_formatter.dart';
import '../../core/widgets/info_banner.dart';
import '../../core/widgets/legal_list_row.dart';
import '../../core/widgets/primary_button.dart';
import '../../core/widgets/prompt_tile.dart';
import '../../core/widgets/section_header.dart';
import '../../data/models/saved_answer.dart';
import '../library/library_screen.dart';
import '../library/saved_answer_detail_view.dart';
import '../shell/app_shell.dart';

/// Home screen adhering to Section 8 of the design specification.
///
/// Features:
/// 1. App bar with balance icon and "AI Law Helper" wordmark.
/// 2. Hero panel with full-width "Ask a legal question" PrimaryButton.
/// 3. "Try asking" section with 4 BNS-focused PromptTiles.
/// 4. "How it works" section with verified 3-step pipeline.
/// 5. (Phase D) "Recent" section with "See all" (shown only if history exists).
/// 6. (Phase D) "Saved" section with "See all" (shown only if saved answers exist).
/// 7. Short disclaimer InfoBanner at the end of scrollable content.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key, this.storageService});

  final LocalStorageService? storageService;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  late final LocalStorageService _storage;
  final ScrollController _scrollController = ScrollController();
  bool _isScrolledUnder = false;

  static const List<String> _samplePrompts = [
    'What is theft under BNS Section 303?',
    'What is the punishment for theft under Section 303?',
    'What happens if someone voluntarily causes hurt upon grave and sudden provocation?',
    'What does the law say about moving movable property without consent?',
  ];

  @override
  void initState() {
    super.initState();
    _storage = widget.storageService ?? FileLocalStorageService.instance;
    _scrollController.addListener(_onScroll);
  }

  void _onScroll() {
    final scrolled =
        _scrollController.hasClients && _scrollController.offset > 0;
    if (scrolled != _isScrolledUnder) {
      setState(() => _isScrolledUnder = scrolled);
    }
  }

  @override
  void dispose() {
    _scrollController.removeListener(_onScroll);
    _scrollController.dispose();
    super.dispose();
  }

  void _navigateToChat([String? prompt]) {
    final nav = AppNavigation.of(context);
    if (nav != null) {
      if (prompt != null) {
        nav.navigateToChatWithPrompt(prompt);
      } else {
        nav.navigateToTab(1); // Ask AI destination index
      }
    }
  }

  void _openSavedAnswer(SavedAnswer answer) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (context) => SavedAnswerDetailView(
          savedAnswer: answer,
          onDelete: () => _storage.deleteSavedAnswer(answer.id),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.canvas,
      appBar: AppBar(
        titleSpacing: 16.0,
        backgroundColor: AppColors.canvas,
        elevation: 0,
        scrolledUnderElevation: 0,
        automaticallyImplyLeading: false,
        toolbarHeight: 56.0,
        title: const Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.balance, size: 24.0, color: AppColors.espresso),
            SizedBox(width: 12.0),
            Flexible(
              child: Text(
                'AI Law Helper',
                style: AppTypography.headlineMedium,
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1.0),
          child: Container(
            color: _isScrolledUnder
                ? AppColors.dividerSubtle
                : Colors.transparent,
            height: 1.0,
          ),
        ),
      ),
      body: LayoutBuilder(
        builder: (context, constraints) {
          final width = constraints.maxWidth;
          final gutter = AppSpacing.gutter(width);
          final maxContentWidth = width >= 840
              ? AppSpacing.maxContentWidthExpanded
              : AppSpacing.maxContentWidthMedium;

          return Align(
            alignment: Alignment.topCenter,
            child: ConstrainedBox(
              constraints: BoxConstraints(maxWidth: maxContentWidth),
              child: SingleChildScrollView(
                controller: _scrollController,
                padding: EdgeInsets.symmetric(
                  horizontal: gutter,
                  vertical: AppSpacing.s24,
                ),
                child: ListenableBuilder(
                  listenable: _storage,
                  builder: (context, _) {
                    final recentHistory = _storage
                        .getHistory()
                        .take(3)
                        .toList();
                    final savedAnswers = _storage
                        .getSavedAnswers()
                        .take(3)
                        .toList();

                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        // 1. Hero panel: Vanilla Custard fill, radius 16, 24 padding + button
                        _buildHeroPanel(),

                        const SizedBox(height: AppSpacing.s24),

                        // 2. "Try asking" section with PromptTiles
                        const SectionHeader(title: 'Try asking'),
                        const SizedBox(height: AppSpacing.s12),
                        ..._samplePrompts.map((prompt) {
                          return Padding(
                            padding: const EdgeInsets.only(
                              bottom: AppSpacing.s8,
                            ),
                            child: PromptTile(
                              prompt: prompt,
                              onTap: () => _navigateToChat(prompt),
                            ),
                          );
                        }),

                        const SizedBox(height: AppSpacing.s24),

                        // 3. "How it works" section header & card
                        const SectionHeader(title: 'How it works'),
                        const SizedBox(height: AppSpacing.s12),
                        _buildHowItWorksCard(),

                        // 4. (Phase D) Recent section: shown only if history exists
                        if (recentHistory.isNotEmpty) ...[
                          const SizedBox(height: AppSpacing.s24),
                          SectionHeader(
                            title: 'Recent',
                            actionLabel: 'See all',
                            onActionPressed: () {
                              AppNavigation.of(context)?.navigateToLibrary(
                                initialTab: LibraryTab.history,
                              );
                            },
                          ),
                          const SizedBox(height: AppSpacing.s12),
                          ...recentHistory.map((item) {
                            return Padding(
                              padding: const EdgeInsets.only(
                                bottom: AppSpacing.s8,
                              ),
                              child: LegalListRow(
                                question: item.question,
                                dateText: DateFormatter.formatRelative(
                                  item.timestamp,
                                ),
                                sourceTitles: item.sourceTitles,
                                onTap: () => _navigateToChat(item.question),
                                onDelete: () =>
                                    _storage.deleteHistoryItem(item.id),
                              ),
                            );
                          }),
                        ],

                        // 5. (Phase D) Saved section: shown only if saved items exist
                        if (savedAnswers.isNotEmpty) ...[
                          const SizedBox(height: AppSpacing.s24),
                          SectionHeader(
                            title: 'Saved',
                            actionLabel: 'See all',
                            onActionPressed: () {
                              AppNavigation.of(context)?.navigateToLibrary(
                                initialTab: LibraryTab.saved,
                              );
                            },
                          ),
                          const SizedBox(height: AppSpacing.s12),
                          ...savedAnswers.map((item) {
                            final sourceTitles = item.sources
                                .map((s) => s.title)
                                .whereType<String>()
                                .where((t) => t.isNotEmpty)
                                .toList();

                            return Padding(
                              padding: const EdgeInsets.only(
                                bottom: AppSpacing.s8,
                              ),
                              child: LegalListRow(
                                question: item.question,
                                dateText: DateFormatter.formatSavedDate(
                                  item.savedAt,
                                ),
                                sourceTitles: sourceTitles,
                                onTap: () => _openSavedAnswer(item),
                                onDelete: () =>
                                    _storage.deleteSavedAnswer(item.id),
                              ),
                            );
                          }),
                        ],

                        const SizedBox(height: AppSpacing.s24),

                        // 6. InfoBanner with short disclaimer
                        const InfoBanner(
                          text: 'AI Law Helper provides general legal information based on the Bharatiya Nyaya Sanhita (BNS). It is not a lawyer and does not replace one.',
                        ),
                      ],
                    );
                  },
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildHeroPanel() {
    return Container(
      decoration: const BoxDecoration(
        color: AppColors.vanillaCustard,
        borderRadius: AppRadius.radius16,
      ),
      padding: const EdgeInsets.all(AppSpacing.s24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Understand the law. Make informed decisions.',
            style: AppTypography.displayLarge,
          ),
          const SizedBox(height: AppSpacing.s12),
          Text(
            'Ask questions about Indian law and explore the legal provisions behind the answers.',
            style: AppTypography.bodyLargeSecondary,
          ),
          const SizedBox(height: AppSpacing.s24),
          PrimaryButton(
            label: 'Ask a legal question',
            trailingIcon: Icons.arrow_forward,
            isFullWidth: true,
            onPressed: () => _navigateToChat(),
          ),
        ],
      ),
    );
  }

  Widget _buildHowItWorksCard() {
    return Card(
      color: AppColors.surface,
      elevation: 0,
      shape: const RoundedRectangleBorder(
        borderRadius: AppRadius.radius16,
        side: BorderSide(color: AppColors.dividerSubtle, width: 1.0),
      ),
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.s24),
        child: Column(
          children: [
            _buildStepRow(
              number: '1',
              title: 'Ask in plain language',
              description: 'Describe your situation or legal question in everyday words.',
            ),
            const Padding(
              padding: EdgeInsets.symmetric(vertical: AppSpacing.s16),
              child: Divider(height: 1.0, color: AppColors.dividerSubtle),
            ),
            _buildStepRow(
              number: '2',
              title: 'Provisions retrieved & verified',
              description: 'The system retrieves matching sections from the Bharatiya Nyaya Sanhita (BNS) and validates citations against verified data.',
            ),
            const Padding(
              padding: EdgeInsets.symmetric(vertical: AppSpacing.s16),
              child: Divider(height: 1.0, color: AppColors.dividerSubtle),
            ),
            _buildStepRow(
              number: '3',
              title: 'Review answer with sources',
              description: 'Read the plain-language explanation alongside the exact statutory text and official India Code references.',
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStepRow({
    required String number,
    required String title,
    required String description,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 32.0,
          height: 32.0,
          decoration: const BoxDecoration(
            color: AppColors.paleSlate,
            shape: BoxShape.circle,
          ),
          child: Center(
            child: Text(
              number,
              style: AppTypography.labelLarge.copyWith(
                color: AppColors.espresso,
              ),
            ),
          ),
        ),
        const SizedBox(width: AppSpacing.s16),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: AppTypography.titleSmall),
              const SizedBox(height: AppSpacing.s4),
              Text(description, style: AppTypography.bodySmallSecondary),
            ],
          ),
        ),
      ],
    );
  }
}
