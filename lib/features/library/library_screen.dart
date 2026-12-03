import 'package:flutter/material.dart';

import '../../core/storage/local_storage_service.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_radius.dart';
import '../../core/theme/app_spacing.dart';
import '../../core/theme/app_typography.dart';
import '../../core/utils/date_formatter.dart';
import '../../core/widgets/app_dialogs.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/info_banner.dart';
import '../../core/widgets/legal_list_row.dart';
import '../../data/models/history_item.dart';
import '../../data/models/saved_answer.dart';
import '../shell/app_shell.dart';
import 'saved_answer_detail_view.dart';

enum LibraryTab { saved, history }

/// Library screen displaying Saved answers and History in adhering to Section 8 of the design specification.
class LibraryScreen extends StatefulWidget {
  const LibraryScreen({
    super.key,
    this.storageService,
    this.initialTab = LibraryTab.saved,
  });

  final LocalStorageService? storageService;
  final LibraryTab initialTab;

  @override
  State<LibraryScreen> createState() => _LibraryScreenState();
}

class _LibraryScreenState extends State<LibraryScreen> {
  late final LocalStorageService _storage;
  late LibraryTab _currentTab;
  final TextEditingController _searchController = TextEditingController();
  String _searchQuery = '';

  @override
  void initState() {
    super.initState();
    _storage = widget.storageService ?? FileLocalStorageService.instance;
    _currentTab = widget.initialTab;
    _searchController.addListener(_onSearchChanged);
  }

  @override
  void didUpdateWidget(covariant LibraryScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.initialTab != oldWidget.initialTab) {
      setState(() => _currentTab = widget.initialTab);
    }
  }

  void _onSearchChanged() {
    final query = _searchController.text.trim().toLowerCase();
    if (query != _searchQuery) {
      setState(() => _searchQuery = query);
    }
  }

  @override
  void dispose() {
    _searchController.removeListener(_onSearchChanged);
    _searchController.dispose();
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

  Future<void> _deleteSavedAnswer(SavedAnswer answer) async {
    final confirmed = await AppDialogs.showConfirmDialog(
      context: context,
      title: 'Delete saved answer?',
      message: 'This will remove this saved answer from your device storage.',
      confirmLabel: 'Delete',
      isDestructive: true,
    );

    if (confirmed == true) {
      await _storage.deleteSavedAnswer(answer.id);
    }
  }

  Future<void> _deleteHistoryItem(HistoryItem item) async {
    final confirmed = await AppDialogs.showConfirmDialog(
      context: context,
      title: 'Delete question from history?',
      message: 'This will remove this question from your device history.',
      confirmLabel: 'Delete',
      isDestructive: true,
    );

    if (confirmed == true) {
      await _storage.deleteHistoryItem(item.id);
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
        title: const Text('Library', style: AppTypography.headlineMedium),
      ),
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            final width = constraints.maxWidth;
            final gutter = AppSpacing.gutter(width);
            final maxContentWidth = width >= 840
                ? AppSpacing.maxContentWidthExpanded
                : (width >= 600
                      ? AppSpacing.maxContentWidthMedium
                      : double.infinity);

            return Align(
              alignment: Alignment.topCenter,
              child: ConstrainedBox(
                constraints: BoxConstraints(maxWidth: maxContentWidth),
                child: Padding(
                  padding: EdgeInsets.symmetric(horizontal: gutter),
                  child: Column(
                    children: [
                      const SizedBox(height: AppSpacing.s12),

                      // Segmented control: Saved / History
                      SizedBox(
                        width: double.infinity,
                        child: SegmentedButton<LibraryTab>(
                          segments: const [
                            ButtonSegment(
                              value: LibraryTab.saved,
                              label: Text('Saved'),
                              icon: Icon(Icons.bookmark_border),
                            ),
                            ButtonSegment(
                              value: LibraryTab.history,
                              label: Text('History'),
                              icon: Icon(Icons.history),
                            ),
                          ],
                          selected: {_currentTab},
                          onSelectionChanged: (selected) {
                            setState(() => _currentTab = selected.first);
                          },
                        ),
                      ),

                      const SizedBox(height: AppSpacing.s16),

                      // Search field (shown only under Saved tab)
                      if (_currentTab == LibraryTab.saved) ...[
                        Container(
                          height: 48.0,
                          decoration: BoxDecoration(
                            color: AppColors.surface,
                            borderRadius: AppRadius.radius12,
                            border: Border.all(
                              color: AppColors.outlineStrong,
                              width: 1.0,
                            ),
                          ),
                          child: TextField(
                            controller: _searchController,
                            style: AppTypography.bodyMedium,
                            decoration: InputDecoration(
                              hintText: 'Search saved answers…',
                              hintStyle: AppTypography.bodyMediumSecondary,
                              prefixIcon: const Icon(
                                Icons.search,
                                color: AppColors.espresso,
                                size: 20.0,
                              ),
                              suffixIcon: _searchQuery.isNotEmpty
                                  ? IconButton(
                                      icon: const Icon(
                                        Icons.clear,
                                        size: 18.0,
                                        color: AppColors.espresso,
                                      ),
                                      onPressed: () =>
                                          _searchController.clear(),
                                    )
                                  : null,
                              border: InputBorder.none,
                              contentPadding: const EdgeInsets.symmetric(
                                vertical: 12.0,
                                horizontal: 12.0,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: AppSpacing.s16),
                      ],

                      // Content: List or EmptyState
                      Expanded(
                        child: ListenableBuilder(
                          listenable: _storage,
                          builder: (context, _) {
                            return _currentTab == LibraryTab.saved
                                ? _buildSavedList()
                                : _buildHistoryList();
                          },
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _buildSavedList() {
    final allSaved = _storage.getSavedAnswers();

    if (allSaved.isEmpty) {
      return Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(vertical: AppSpacing.s32),
          child: EmptyState(
            icon: Icons.bookmark_border,
            title: 'No saved answers',
            message:
                'Save answers from Ask AI to easily review them here later.',
            secondaryActionLabel: 'Ask a question',
            onSecondaryAction: () => _navigateToChat(),
          ),
        ),
      );
    }

    final filtered = _searchQuery.isEmpty
        ? allSaved
        : allSaved
              .where(
                (s) =>
                    s.question.toLowerCase().contains(_searchQuery) ||
                    s.answer.toLowerCase().contains(_searchQuery),
              )
              .toList();

    if (filtered.isEmpty) {
      return Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(vertical: AppSpacing.s32),
          child: EmptyState(
            icon: Icons.search_off,
            title: 'No matches found',
            message: 'No saved answers match "$_searchQuery".',
          ),
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.only(bottom: AppSpacing.s16),
      itemCount: filtered.length + 1, // +1 for the local-only InfoBanner
      itemBuilder: (context, index) {
        if (index == filtered.length) {
          return const Padding(
            padding: EdgeInsets.only(top: AppSpacing.s16),
            child: InfoBanner(
              text: 'Saved answers are stored in the app\'s local storage and are not independently synced by this app. Depending on your device and backup settings, standard operating-system backups, such as Android Google Drive Auto Backup, may include local app data.',
            ),
          );
        }

        final item = filtered[index];
        final sourceTitles = item.sources
            .map((s) => s.title)
            .whereType<String>()
            .where((t) => t.isNotEmpty)
            .toList();

        return Padding(
          padding: const EdgeInsets.only(bottom: AppSpacing.s12),
          child: LegalListRow(
            question: item.question,
            dateText: DateFormatter.formatSavedDate(item.savedAt),
            sourceTitles: sourceTitles,
            onTap: () => _openSavedAnswer(item),
            onDelete: () => _deleteSavedAnswer(item),
          ),
        );
      },
    );
  }

  Widget _buildHistoryList() {
    final history = _storage.getHistory();

    if (history.isEmpty) {
      return Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(vertical: AppSpacing.s32),
          child: EmptyState(
            icon: Icons.history,
            title: 'No question history',
            message: 'Questions you ask will appear here so you can easily revisit them.',
            secondaryActionLabel: 'Ask a question',
            onSecondaryAction: () => _navigateToChat(),
          ),
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.only(bottom: AppSpacing.s16),
      itemCount: history.length + 1, // +1 for the local-only InfoBanner
      itemBuilder: (context, index) {
        if (index == history.length) {
          return const Padding(
            padding: EdgeInsets.only(top: AppSpacing.s16),
            child: InfoBanner(text: 'Stored on this device only. Not synced.'),
          );
        }

        final item = history[index];

        return Padding(
          padding: const EdgeInsets.only(bottom: AppSpacing.s12),
          child: LegalListRow(
            question: item.question,
            dateText: DateFormatter.formatRelative(item.timestamp),
            sourceTitles: item.sourceTitles,
            onTap: () => _navigateToChat(item.question),
            onDelete: () => _deleteHistoryItem(item),
          ),
        );
      },
    );
  }
}
