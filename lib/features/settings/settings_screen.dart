import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/storage/local_storage_service.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_radius.dart';
import '../../core/theme/app_spacing.dart';
import '../../core/theme/app_typography.dart';
import '../../core/widgets/app_dialogs.dart';
import '../../core/widgets/app_snackbars.dart';
import '../../core/widgets/info_banner.dart';

/// Full Settings screen adhering strictly to Section 8 of the design specification.
///
/// Features:
/// - Appearance section: SegmentedButton for System, Light, and Dark themes.
/// - Data & Privacy section: Local storage explanation, Clear history, and Clear saved answers with confirm dialogs.
/// - Connection Status section: Real-time health check against backend server.
/// - About section: Application name, version, and legal knowledge base scope.
/// - Disclaimer section: Full legal disclaimer always visible in an InfoBanner.
class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key, this.storageService, this.apiClient});

  final LocalStorageService? storageService;
  final ApiClient? apiClient;

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  late final LocalStorageService _storage;
  late final ApiClient _apiClient;

  bool? _isConnected;
  bool _isCheckingConnection = false;

  @override
  void initState() {
    super.initState();
    _storage = widget.storageService ?? FileLocalStorageService.instance;
    _apiClient = widget.apiClient ?? ApiClient();
    if (widget.apiClient != null) {
      _checkServerConnection();
    }
  }

  Future<void> _checkServerConnection() async {
    if (!mounted) return;
    setState(() => _isCheckingConnection = true);

    try {
      final healthy = await _apiClient.checkHealth();
      if (mounted) {
        setState(() {
          _isConnected = healthy;
          _isCheckingConnection = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _isConnected = false;
          _isCheckingConnection = false;
        });
      }
    }
  }

  Future<void> _handleClearHistory() async {
    final confirmed = await AppDialogs.showConfirmDialog(
      context: context,
      title: 'Clear question history?',
      message:
          'This will permanently remove all past questions from this device.',
      confirmLabel: 'Clear history',
      isDestructive: true,
    );

    if (confirmed == true && mounted) {
      await _storage.clearHistory();
      if (mounted) {
        AppSnackbars.showSuccess(context, 'History cleared');
      }
    }
  }

  Future<void> _handleClearSavedAnswers() async {
    final confirmed = await AppDialogs.showConfirmDialog(
      context: context,
      title: 'Clear saved answers?',
      message: 'This will permanently remove all saved legal answers from this device.',
      confirmLabel: 'Clear saved answers',
      isDestructive: true,
    );

    if (confirmed == true && mounted) {
      await _storage.clearSavedAnswers();
      if (mounted) {
        AppSnackbars.showSuccess(context, 'Saved answers cleared');
      }
    }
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
        title: const Text('Settings', style: AppTypography.headlineMedium),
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
                padding: EdgeInsets.symmetric(
                  horizontal: gutter,
                  vertical: AppSpacing.s24,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    // --- 1. Appearance Section ---
                    Text(
                      'APPEARANCE',
                      style: AppTypography.labelSmallSecondary,
                    ),
                    const SizedBox(height: AppSpacing.s8),
                    ListenableBuilder(
                      listenable: _storage,
                      builder: (context, _) {
                        final currentMode = _storage.getThemeMode();
                        return SizedBox(
                          width: double.infinity,
                          child: SegmentedButton<ThemeMode>(
                            segments: const [
                              ButtonSegment(
                                value: ThemeMode.system,
                                label: Text('System'),
                                icon: Icon(Icons.brightness_auto),
                              ),
                              ButtonSegment(
                                value: ThemeMode.light,
                                label: Text('Light'),
                                icon: Icon(Icons.light_mode),
                              ),
                              ButtonSegment(
                                value: ThemeMode.dark,
                                label: Text('Dark'),
                                icon: Icon(Icons.dark_mode),
                              ),
                            ],
                            selected: {currentMode},
                            onSelectionChanged: (selected) {
                              _storage.saveThemeMode(selected.first);
                            },
                          ),
                        );
                      },
                    ),

                    const SizedBox(height: AppSpacing.s24),

                    // --- 2. Data and Privacy Section ---
                    Text(
                      'DATA AND PRIVACY',
                      style: AppTypography.labelSmallSecondary,
                    ),
                    const SizedBox(height: AppSpacing.s8),
                    const InfoBanner(
                      text: 'Your conversation history and saved answers are stored in the app\'s local storage. The app does not independently sync your data to remote servers or send it to analytics services. Depending on your device and backup settings, standard operating-system backups, such as Android Google Drive Auto Backup, may include local app data.',
                    ),
                    const SizedBox(height: AppSpacing.s8),
                    Card(
                      color: AppColors.surface,
                      elevation: 0,
                      shape: const RoundedRectangleBorder(
                        borderRadius: AppRadius.radius16,
                        side: BorderSide(
                          color: AppColors.dividerSubtle,
                          width: 1.0,
                        ),
                      ),
                      child: Column(
                        children: [
                          _buildDestructiveActionRow(
                            title: 'Clear history',
                            subtitle:
                                'Remove all questions asked on this device',
                            icon: Icons.delete_outline,
                            onTap: _handleClearHistory,
                          ),
                          const Divider(
                            height: 1.0,
                            color: AppColors.dividerSubtle,
                          ),
                          _buildDestructiveActionRow(
                            title: 'Clear saved answers',
                            subtitle:
                                'Remove all saved legal answers on this device',
                            icon: Icons.bookmark_remove_outlined,
                            onTap: _handleClearSavedAnswers,
                          ),
                        ],
                      ),
                    ),

                    const SizedBox(height: AppSpacing.s24),

                    // --- 3. Connection Status Section ---
                    Text(
                      'CONNECTION STATUS',
                      style: AppTypography.labelSmallSecondary,
                    ),
                    const SizedBox(height: AppSpacing.s8),
                    Card(
                      color: AppColors.surface,
                      elevation: 0,
                      shape: const RoundedRectangleBorder(
                        borderRadius: AppRadius.radius16,
                        side: BorderSide(
                          color: AppColors.dividerSubtle,
                          width: 1.0,
                        ),
                      ),
                      child: Column(
                        children: [
                          Container(
                            constraints: const BoxConstraints(minHeight: 56.0),
                            padding: const EdgeInsets.symmetric(
                              horizontal: 16.0,
                              vertical: 12.0,
                            ),
                            child: Row(
                              children: [
                                const Expanded(
                                  child: Text(
                                    'Backend Server',
                                    style: AppTypography.titleSmall,
                                  ),
                                ),
                                const SizedBox(width: 8.0),
                                if (_isCheckingConnection) ...[
                                  Text(
                                    'Checking…',
                                    style: AppTypography.bodySmallSecondary,
                                  ),
                                ] else ...[
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8.0,
                                      vertical: 4.0,
                                    ),
                                    decoration: BoxDecoration(
                                      color: _isConnected == true
                                          ? AppColors.lightGreen
                                          : AppColors.paleSlateTint,
                                      borderRadius: BorderRadius.circular(8.0),
                                    ),
                                    child: Text(
                                      _isConnected == true
                                          ? 'Connected'
                                          : (_isConnected == false
                                                ? 'Offline'
                                                : 'Tap to check'),
                                      style: AppTypography.labelSmall.copyWith(
                                        color: AppColors.espresso,
                                      ),
                                    ),
                                  ),
                                ],
                                IconButton(
                                  icon: const Icon(
                                    Icons.refresh,
                                    size: 20.0,
                                    color: AppColors.espresso,
                                  ),
                                  tooltip: 'Check connection',
                                  onPressed: _isCheckingConnection
                                      ? null
                                      : _checkServerConnection,
                                ),
                              ],
                            ),
                          ),
                          const Divider(
                            height: 1.0,
                            color: AppColors.dividerSubtle,
                          ),
                          _buildSettingRow(
                            title: 'Configured URL',
                            value: _apiClient.effectiveBaseUrl,
                          ),
                        ],
                      ),
                    ),

                    const SizedBox(height: AppSpacing.s24),

                    // --- 4. About Section ---
                    Text('ABOUT', style: AppTypography.labelSmallSecondary),
                    const SizedBox(height: AppSpacing.s8),
                    Card(
                      color: AppColors.surface,
                      elevation: 0,
                      shape: const RoundedRectangleBorder(
                        borderRadius: AppRadius.radius16,
                        side: BorderSide(
                          color: AppColors.dividerSubtle,
                          width: 1.0,
                        ),
                      ),
                      child: Column(
                        children: [
                          _buildSettingRow(
                            title: 'Application',
                            value: 'AI Law Helper',
                          ),
                          const Divider(
                            height: 1.0,
                            color: AppColors.dividerSubtle,
                          ),
                          _buildSettingRow(
                            title: 'Version',
                            value: '1.0.0 (BNS Edition)',
                          ),
                          const Divider(
                            height: 1.0,
                            color: AppColors.dividerSubtle,
                          ),
                          _buildSettingRow(
                            title: 'Legal Knowledge Base',
                            value: 'Bharatiya Nyaya Sanhita, 2023',
                          ),
                        ],
                      ),
                    ),

                    const SizedBox(height: AppSpacing.s24),

                    // --- 5. Disclaimer Section ---
                    Text(
                      'DISCLAIMER',
                      style: AppTypography.labelSmallSecondary,
                    ),
                    const SizedBox(height: AppSpacing.s8),
                    const InfoBanner(
                      text: 'AI-generated legal explanations may be incomplete or inaccurate and may not reflect the latest changes in law. Review the cited legal provisions and consult a qualified legal professional for advice about your specific circumstances.',
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildSettingRow({required String title, required String value}) {
    return Container(
      constraints: const BoxConstraints(minHeight: 56.0),
      padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 12.0),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Expanded(child: Text(title, style: AppTypography.titleSmall)),
          const SizedBox(width: 12.0),
          Flexible(
            child: Text(
              value,
              style: AppTypography.bodyMediumSecondary,
              textAlign: TextAlign.end,
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDestructiveActionRow({
    required String title,
    required String subtitle,
    required IconData icon,
    required VoidCallback onTap,
  }) {
    return InkWell(
      borderRadius: AppRadius.radius16,
      onTap: onTap,
      child: Container(
        constraints: const BoxConstraints(minHeight: 56.0),
        padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 12.0),
        child: Row(
          children: [
            Icon(icon, color: AppColors.error, size: 24.0),
            const SizedBox(width: 16.0),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: AppTypography.titleSmall.copyWith(
                      color: AppColors.error,
                    ),
                  ),
                  const SizedBox(height: 2.0),
                  Text(subtitle, style: AppTypography.bodySmallSecondary),
                ],
              ),
            ),
            const Icon(Icons.chevron_right, color: AppColors.error, size: 20.0),
          ],
        ),
      ),
    );
  }
}
