const HAS_ZONE = /(Z|[+-]\d{2}:?\d{2})$/;

/** The API returns UTC; LocalDateTime has no timezone in JSON, so append Z. */
export function parseApiDate(value: string): Date {
  if (!value.includes('T') || HAS_ZONE.test(value)) return new Date(value);
  return new Date(`${value}Z`);
}

const toDate = (d: Date | string) => (typeof d === 'string' ? parseApiDate(d) : d);

const dateTimeFmt = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const dayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

export const formatDateTime = (d: Date | string) => dateTimeFmt.format(toDate(d));
export const formatTime = (d: Date | string) => timeFmt.format(toDate(d));
export const formatDay = (d: Date | string) => dayFmt.format(toDate(d));