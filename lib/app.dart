import 'package:flutter/material.dart';

import 'core/storage/local_storage_service.dart';
import 'core/theme/app_theme.dart';
import 'features/shell/app_shell.dart';

/// Root application widget separated from Firebase initialization for fast testability.
class AiLawHelperApp extends StatefulWidget {
  const AiLawHelperApp({super.key, this.storageService});

  final LocalStorageService? storageService;

  @override
  State<AiLawHelperApp> createState() => _AiLawHelperAppState();
}

class _AiLawHelperAppState extends State<AiLawHelperApp> {
  late final LocalStorageService _storage;

  @override
  void initState() {
    super.initState();
    _storage = widget.storageService ?? FileLocalStorageService.instance;
    _storage.init();
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: _storage,
      builder: (context, _) {
        return MaterialApp(
          title: 'AI Law Helper',
          debugShowCheckedModeBanner: false,
          theme: AppTheme.lightTheme,
          darkTheme: AppTheme.darkTheme,
          themeMode: _storage.getThemeMode(),
          home: AppShell(storageService: _storage),
        );
      },
    );
  }
}
