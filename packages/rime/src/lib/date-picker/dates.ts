const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;
// ICU versions disagree on these separators, so Node and browsers would otherwise produce
// different server and client labels.
const ICU_SPACES = /[\u00a0\u2009\u202f]/g;

function utcDate(year: number, month: number, day: number): Date {
	const date = new Date(0);
	// Date.UTC maps years 0 to 99 onto 1900 to 1999.
	date.setUTCFullYear(year, month, day);
	return date;
}

function toIso(date: Date): string {
	const year = String(date.getUTCFullYear()).padStart(4, '0');
	const month = String(date.getUTCMonth() + 1).padStart(2, '0');
	const day = String(date.getUTCDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}

export function isIsoDate(value: unknown): value is string {
	if (typeof value !== 'string') return false;
	const match = ISO_DATE.exec(value);
	if (!match) return false;
	const date = utcDate(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
	return toIso(date) === value;
}

function parse(value: string): Date {
	if (!isIsoDate(value)) {
		throw new TypeError(`Expected a real date in YYYY-MM-DD format, received: ${String(value)}`);
	}
	const [year, month, day] = value.split('-').map(Number);
	return utcDate(year, month - 1, day);
}

export function today(): string {
	const now = new Date();
	return toIso(utcDate(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function addDays(date: string, days: number): string {
	const parsed = parse(date);
	return toIso(utcDate(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate() + days));
}

export function addMonths(date: string, months: number): string {
	const parsed = parse(date);
	const year = parsed.getUTCFullYear();
	const month = parsed.getUTCMonth() + months;
	const lastDayOfTarget = utcDate(year, month + 1, 0).getUTCDate();
	return toIso(utcDate(year, month, Math.min(parsed.getUTCDate(), lastDayOfTarget)));
}

export function startOfMonth(date: string): string {
	const parsed = parse(date);
	return toIso(utcDate(parsed.getUTCFullYear(), parsed.getUTCMonth(), 1));
}

export function endOfMonth(date: string): string {
	const parsed = parse(date);
	return toIso(utcDate(parsed.getUTCFullYear(), parsed.getUTCMonth() + 1, 0));
}

export function compareDates(a: string, b: string): -1 | 0 | 1 {
	const difference = parse(a).getTime() - parse(b).getTime();
	if (difference === 0) return 0;
	return difference < 0 ? -1 : 1;
}

/** Counts both endpoints, so a same-day range has length 1. */
export function rangeLength(start: string, end: string): number {
	return (parse(end).getTime() - parse(start).getTime()) / MS_PER_DAY + 1;
}

/** 0 is Sunday. */
export function dayOfWeek(date: string): number {
	return parse(date).getUTCDay();
}

export function formatDate(
	date: string,
	locale: string,
	options: Intl.DateTimeFormatOptions
): string {
	return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' })
		.format(parse(date))
		.replace(ICU_SPACES, ' ');
}

export function formatDateRange(
	start: string,
	end: string,
	locale: string,
	options: Intl.DateTimeFormatOptions
): string {
	return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' })
		.formatRange(parse(start), parse(end))
		.replace(ICU_SPACES, ' ');
}

type NumericPart = 'day' | 'month' | 'year';

const PART_PATTERN: Record<NumericPart, string> = { day: 'DD', month: 'MM', year: 'YYYY' };
const BIDI_MARKS = /[‎‏؜]/g;
// Latin digits so the text can be parsed back regardless of the locale's numbering system.
const NUMERIC_DATE: Intl.DateTimeFormatOptions = {
	day: '2-digit',
	month: '2-digit',
	year: 'numeric',
	numberingSystem: 'latn'
};

function numericParts(locale: string): { order: NumericPart[]; separator: string } {
	const parts = new Intl.DateTimeFormat(locale, { ...NUMERIC_DATE, timeZone: 'UTC' }).formatToParts(
		new Date(0)
	);
	const order = parts
		.map((part) => part.type)
		.filter((type): type is NumericPart => type === 'day' || type === 'month' || type === 'year');
	const literal = parts.find((part) => part.type === 'literal')?.value ?? '';
	// Arabic locales wrap the separator in right-to-left marks.
	const separator = literal.replace(BIDI_MARKS, '').trim() || '/';
	return { order, separator };
}

/** The locale's numeric date shape, e.g. DD/MM/YYYY for en-GB. */
export function numericDatePattern(locale: string): string {
	const { order, separator } = numericParts(locale);
	return order.map((part) => PART_PATTERN[part]).join(separator);
}

export function formatNumericDate(date: string, locale: string): string {
	return formatDate(date, locale, NUMERIC_DATE);
}

/** Reads a date typed in the locale's numeric order; any non-digit separates parts. Null when it is not a real date. */
export function parseNumericDate(text: string, locale: string): string | null {
	const groups = text.trim().split(/\D+/).filter(Boolean);
	const { order } = numericParts(locale);
	if (groups.length !== order.length) return null;
	const byPart = Object.fromEntries(order.map((part, index) => [part, groups[index]]));
	if (byPart.year.length !== 4 || byPart.month.length > 2 || byPart.day.length > 2) return null;
	const iso = `${byPart.year}-${byPart.month.padStart(2, '0')}-${byPart.day.padStart(2, '0')}`;
	return isIsoDate(iso) ? iso : null;
}
