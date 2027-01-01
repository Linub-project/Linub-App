const seoulDateTime = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function parseServerDateTime(input: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2})?$/.exec(input);
  if (!match) return undefined;
  const [, year, month, day, hour, minute, second = '00', fraction = '', zone = '+09:00'] = match;
  if (+hour > 23 || +minute > 59 || +second > 59) return undefined;
  const calendar = new Date(year + '-' + month + '-' + day + 'T00:00:00Z');
  if (!Number.isFinite(calendar.getTime()) || calendar.getUTCDate() !== +day ||
    calendar.getUTCMonth() + 1 !== +month) return undefined;
  const value = new Date(year + '-' + month + '-' + day + 'T' + hour + ':' + minute + ':' + second +
    '.' + fraction.slice(0, 3).padEnd(3, '0') + zone);
  return Number.isFinite(value.getTime()) ? value : undefined;
}

export function formatServerDateTime(input: string) {
  const date = parseServerDateTime(input);
  return date ? seoulDateTime.format(date) : '—';
}

export function formatNumber(value: number) {
  return Number.isFinite(value) ? value.toLocaleString('ko-KR') : '—';
}

export function formatFileSize(bytes: number) {
  if (!Number.isSafeInteger(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return formatNumber(bytes) + ' B';
  const units = ['KiB', 'MiB', 'GiB', 'TiB', 'PiB'];
  let size = bytes / 1024;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit++;
  }
  return formatNumber(Math.round(size * 10) / 10) + ' ' + units[unit];
}
