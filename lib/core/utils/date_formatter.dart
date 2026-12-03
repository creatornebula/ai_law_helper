/// Simple date formatting utility with zero external dependencies.
class DateFormatter {
  DateFormatter._();

  static const List<String> _months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  /// Formats date as e.g. "Oct 11, 2026"
  static String formatDate(DateTime date) {
    final m = _months[date.month - 1];
    return '$m ${date.day}, ${date.year}';
  }

  /// Formats date as e.g. "Saved on Oct 11, 2026"
  static String formatSavedDate(DateTime date) {
    return 'Saved on ${formatDate(date)}';
  }

  /// Formats relative timestamp, e.g. "Just now", "5m ago", "2h ago", "Yesterday", or "Oct 11"
  static String formatRelative(DateTime date, {DateTime? now}) {
    final current = now ?? DateTime.now();
    final difference = current.difference(date);

    if (difference.isNegative || difference.inSeconds < 60) {
      return 'Just now';
    } else if (difference.inMinutes < 60) {
      return '${difference.inMinutes}m ago';
    } else if (difference.inHours < 24) {
      return '${difference.inHours}h ago';
    } else if (difference.inDays == 1) {
      return 'Yesterday';
    } else if (difference.inDays < 7) {
      return '${difference.inDays}d ago';
    } else if (date.year == current.year) {
      return '${_months[date.month - 1]} ${date.day}';
    } else {
      return formatDate(date);
    }
  }
}
