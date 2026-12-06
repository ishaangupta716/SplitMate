const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const timeFormatter = new Intl.DateTimeFormat('en-IN', {
  hour: 'numeric',
  minute: '2-digit',
});

function toValidDate(value: string | number | Date): Date | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** 4 Dec 2026 */
export function formatDate(value: string | number | Date): string {
  const date = toValidDate(value);
  return date ? dateFormatter.format(date) : '';
}

/** 6:42 pm */
export function formatTime(value: string | number | Date): string {
  const date = toValidDate(value);
  return date ? timeFormatter.format(date) : '';
}

/** First letter of a name, upper-cased, for avatars. */
export function getInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? Array.from(trimmed)[0].toUpperCase() : '?';
}
