import 'package:flutter/material.dart';

import '../../core/storage/local_storage_service.dart';
import '../../core/theme/app_colors.dart';
import '../chat/chat_controller.dart';
import '../chat/chat_screen.dart';
import '../home/home_screen.dart';
import '../library/library_screen.dart';
import '../settings/settings_screen.dart';

/// InheritedWidget providing tab switching and navigation from other screens.
class AppNavigation extends InheritedWidget {
  const AppNavigation({
    super.key,
    required this.navigateToTab,
    required this.navigateToChatWithPrompt,
    required this.navigateToLibrary,
    required super.child,
  });

  final void Function(int index) navigateToTab;
  final void Function(String prompt) navigateToChatWithPrompt;
  final void Function({LibraryTab initialTab}) navigateToLibrary;

  static AppNavigation? of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<AppNavigation>();

  @override
  bool updateShouldNotify(AppNavigation oldWidget) => false;
}

/// App destination metadata.
class AppDestination {
  const AppDestination({
    required this.label,
    required this.icon,
    required this.selectedIcon,
    required this.builder,
  });

  final String label;
  final IconData icon;
  final IconData selectedIcon;
  final Widget Function(BuildContext) builder;
}

/// AppShell: Responsive shell that adapts between NavigationBar (< 840 dp)
/// and NavigationRail (>= 840 dp).
///
/// In Phase D, exposes all four completed destinations:
/// Home, Ask AI, Library, and Settings.
/// Preserves tab state with [IndexedStack].
class AppShell extends StatefulWidget {
  const AppShell({super.key, this.storageService});

  final LocalStorageService? storageService;

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  int _currentIndex = 0;
  String? _pendingDraft;
  LibraryTab _libraryInitialTab = LibraryTab.saved;

  void _navigateToTab(int index) {
    if (index >= 0 && index < _destinations.length) {
      setState(() => _currentIndex = index);
    }
  }

  void _navigateToChatWithPrompt(String prompt) {
    setState(() {
      _pendingDraft = prompt;
      _currentIndex = 1; // Ask AI destination index
    });
  }

  void _navigateToLibrary({LibraryTab initialTab = LibraryTab.saved}) {
    setState(() {
      _libraryInitialTab = initialTab;
      _currentIndex = 2; // Library destination index
    });
  }

  late final List<AppDestination> _destinations = [
    AppDestination(
      label: 'Home',
      icon: Icons.home_outlined,
      selectedIcon: Icons.home,
      builder: (context) => HomeScreen(storageService: widget.storageService),
    ),
    AppDestination(
      label: 'Ask AI',
      icon: Icons.chat_bubble_outline,
      selectedIcon: Icons.chat_bubble,
      builder: (context) => ChatScreen(
        initialDraft: _pendingDraft,
        controller: widget.storageService != null
            ? ChatController(storageService: widget.storageService)
            : null,
      ),
    ),
    AppDestination(
      label: 'Library',
      icon: Icons.bookmarks_outlined,
      selectedIcon: Icons.bookmarks,
      builder: (context) => LibraryScreen(
        storageService: widget.storageService,
        initialTab: _libraryInitialTab,
      ),
    ),
    AppDestination(
      label: 'Settings',
      icon: Icons.settings_outlined,
      selectedIcon: Icons.settings,
      builder: (context) =>
          SettingsScreen(storageService: widget.storageService),
    ),
  ];

  @override
  Widget build(BuildContext context) {
    return AppNavigation(
      navigateToTab: _navigateToTab,
      navigateToChatWithPrompt: _navigateToChatWithPrompt,
      navigateToLibrary: _navigateToLibrary,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final isExpanded = constraints.maxWidth >= 840.0;

          if (isExpanded) {
            return Scaffold(
              backgroundColor: AppColors.canvas,
              body: Row(
                children: [
                  NavigationRail(
                    selectedIndex: _currentIndex,
                    onDestinationSelected: _navigateToTab,
                    labelType: NavigationRailLabelType.all,
                    backgroundColor: AppColors.canvas,
                    indicatorColor: AppColors.paleSlate,
                    destinations: _destinations.map((dest) {
                      return NavigationRailDestination(
                        icon: Icon(dest.icon),
                        selectedIcon: Icon(dest.selectedIcon),
                        label: Text(dest.label),
                      );
                    }).toList(),
                  ),
                  const VerticalDivider(
                    thickness: 1.0,
                    width: 1.0,
                    color: AppColors.dividerSubtle,
                  ),
                  Expanded(
                    child: IndexedStack(
                      index: _currentIndex,
                      children: _destinations
                          .map((dest) => dest.builder(context))
                          .toList(),
                    ),
                  ),
                ],
              ),
            );
          }

          return Scaffold(
            backgroundColor: AppColors.canvas,
            body: IndexedStack(
              index: _currentIndex,
              children: _destinations
                  .map((dest) => dest.builder(context))
                  .toList(),
            ),
            bottomNavigationBar: NavigationBar(
              selectedIndex: _currentIndex,
              onDestinationSelected: _navigateToTab,
              backgroundColor: AppColors.canvas,
              indicatorColor: AppColors.paleSlate,
              height: 80.0,
              destinations: _destinations.map((dest) {
                return NavigationDestination(
                  icon: Icon(dest.icon),
                  selectedIcon: Icon(dest.selectedIcon),
                  label: dest.label,
                );
              }).toList(),
            ),
          );
        },
      ),
    );
  }
}
