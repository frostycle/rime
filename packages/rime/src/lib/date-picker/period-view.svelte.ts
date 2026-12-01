import { tick } from 'svelte';
import { interactionProps } from '../internal/interaction.js';
import type { CalendarLabels } from './calendar.svelte.js';
import { endOfMonth, formatDate, today } from './dates.js';
import type { ElementProps } from './types.js';

export type View = 'day' | 'year' | 'month';

export type PeriodCellState = {
	value: number;
	label: string;
	selected: boolean;
	current: boolean;
	disabled: boolean;
};

export type PeriodLabels = Pick<
	CalendarLabels,
	'chooseYear' | 'chooseMonth' | 'previousYear' | 'nextYear'
>;

export type PeriodViewOptions = {
	min?: string;
	max?: string;
	locale: string;
	anchor: () => string | null;
	visibleMonth: () => string;
	rtl: () => boolean;
	labels: PeriodLabels;
	onPickMonth: (month: string) => void;
};

const YEAR_COLUMNS = 4;
const MONTH_COLUMNS = 3;
const MONTHS_PER_YEAR = 12;
const YEARS_PER_PAGE = 20;
const DEFAULT_YEAR_SPAN = 120;

function yearOf(date: string): number {
	return Number(date.slice(0, 4));
}

function monthOf(date: string): number {
	return Number(date.slice(5, 7)) - 1;
}

function firstOfMonth(year: number, month: number): string {
	return `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}-01`;
}

function chunk<T>(items: T[], size: number): T[][] {
	return Array.from({ length: Math.ceil(items.length / size) }, (_, row) =>
		items.slice(row * size, row * size + size)
	);
}

function clamp(value: number, low: number, high: number): number {
	return Math.min(high, Math.max(low, value));
}

function dataFlag(on: boolean): '' | undefined {
	return on ? '' : undefined;
}

export class PeriodView {
	#options: () => PeriodViewOptions;
	#root: HTMLElement | null = null;
	#returnMonth = '';

	view = $state<View>('day');
	focusedYear = $state(0);
	focusedMonth = $state(0);

	yearBounds = $derived.by(() => {
		const { min, max } = this.#options();
		const thisYear = yearOf(today());
		const minYear = min === undefined ? undefined : yearOf(min);
		const maxYear = max === undefined ? undefined : yearOf(max);
		return {
			first: minYear ?? Math.min(thisYear, maxYear ?? thisYear) - DEFAULT_YEAR_SPAN,
			last: maxYear ?? Math.max(thisYear, minYear ?? thisYear) + DEFAULT_YEAR_SPAN
		};
	});

	rows: PeriodCellState[][] = $derived.by(() => {
		if (this.view === 'year') return chunk(this.#yearCells(), YEAR_COLUMNS);
		if (this.view === 'month') return chunk(this.#monthCells(), MONTH_COLUMNS);
		return [];
	});

	title = $derived.by(() => {
		const { first, last } = this.yearBounds;
		if (this.view === 'year') return `${this.#formatYear(first)} – ${this.#formatYear(last)}`;
		return this.#formatYear(this.focusedYear);
	});

	constructor(options: () => PeriodViewOptions) {
		this.#options = options;
	}

	#formatYear(year: number): string {
		return formatDate(firstOfMonth(year, 0), this.#options().locale, { year: 'numeric' });
	}

	#yearCells(): PeriodCellState[] {
		const { first, last } = this.yearBounds;
		const anchor = this.#options().anchor();
		const thisYear = yearOf(today());
		return Array.from({ length: last - first + 1 }, (_, index) => {
			const year = first + index;
			return {
				value: year,
				label: this.#formatYear(year),
				selected: anchor !== null && yearOf(anchor) === year,
				current: year === thisYear,
				disabled: false
			};
		});
	}

	#monthCells(): PeriodCellState[] {
		const { min, max, locale, anchor: anchorOf } = this.#options();
		const anchor = anchorOf();
		const now = today();
		const year = this.focusedYear;
		return Array.from({ length: MONTHS_PER_YEAR }, (_, month) => {
			const start = firstOfMonth(year, month);
			return {
				value: month,
				label: formatDate(start, locale, { month: 'long' }),
				selected: anchor !== null && yearOf(anchor) === year && monthOf(anchor) === month,
				current: yearOf(now) === year && monthOf(now) === month,
				disabled: (min !== undefined && endOfMonth(start) < min) || (max !== undefined && start > max)
			};
		});
	}

	#focusedValue(): number {
		return this.view === 'year' ? this.focusedYear : this.focusedMonth;
	}

	async #focusCell(scroll: boolean): Promise<void> {
		await tick();
		const element = this.#root?.querySelector<HTMLElement>(`[data-value="${this.#focusedValue()}"]`);
		element?.focus();
		if (scroll) element?.scrollIntoView({ block: 'center' });
	}

	#targetOfKey(event: KeyboardEvent, columns: number, index: number): number | null {
		const forward = this.#options().rtl() ? -1 : 1;
		const column = index % columns;
		switch (event.key) {
			case 'ArrowRight':
				return forward;
			case 'ArrowLeft':
				return -forward;
			case 'ArrowDown':
				return columns;
			case 'ArrowUp':
				return -columns;
			case 'Home':
				return -column;
			case 'End':
				return columns - 1 - column;
			default:
				return null;
		}
	}

	#onYearKeydown(event: KeyboardEvent): void {
		const { first, last } = this.yearBounds;
		const page = event.key === 'PageDown' ? YEARS_PER_PAGE : event.key === 'PageUp' ? -YEARS_PER_PAGE : null;
		const delta = page ?? this.#targetOfKey(event, YEAR_COLUMNS, this.focusedYear - first);
		if (delta === null) return;
		event.preventDefault();
		this.focusedYear = clamp(this.focusedYear + delta, first, last);
		void this.#focusCell(false);
	}

	#onMonthKeydown(event: KeyboardEvent): void {
		if (event.key === 'PageDown' || event.key === 'PageUp') {
			event.preventDefault();
			this.stepYear(event.key === 'PageDown' ? 1 : -1);
			void this.#focusCell(false);
			return;
		}
		const delta = this.#targetOfKey(event, MONTH_COLUMNS, this.focusedMonth);
		if (delta === null) return;
		event.preventDefault();
		const target = this.focusedMonth + delta;
		if (target < 0 || target >= MONTHS_PER_YEAR) return;
		this.focusedMonth = target;
		void this.#focusCell(false);
	}

	#pick(cell: PeriodCellState): void {
		if (cell.disabled) return;
		if (this.view === 'year') {
			this.openMonths(cell.value);
			return;
		}
		this.view = 'day';
		this.#options().onPickMonth(firstOfMonth(this.focusedYear, cell.value));
	}

	openYears(): void {
		if (this.view === 'day') {
			const visible = this.#options().visibleMonth();
			this.#returnMonth = visible;
			this.focusedYear = yearOf(visible);
			this.focusedMonth = monthOf(visible);
		}
		const { first, last } = this.yearBounds;
		this.focusedYear = clamp(this.focusedYear, first, last);
		this.view = 'year';
		void this.#focusCell(true);
	}

	openMonths(year: number): void {
		this.focusedYear = year;
		this.view = 'month';
		void this.#focusCell(false);
	}

	stepYear(delta: 1 | -1): void {
		const { first, last } = this.yearBounds;
		this.focusedYear = clamp(this.focusedYear + delta, first, last);
	}

	back(): boolean {
		if (this.view === 'month') {
			this.openYears();
			return true;
		}
		if (this.view === 'year') {
			this.view = 'day';
			this.#options().onPickMonth(this.#returnMonth);
			return true;
		}
		return false;
	}

	reset(): void {
		this.view = 'day';
	}

	cellProps(cell: PeriodCellState): ElementProps {
		const { locale } = this.#options();
		const label =
			this.view === 'month'
				? formatDate(firstOfMonth(this.focusedYear, cell.value), locale, { month: 'long', year: 'numeric' })
				: cell.label;
		return {
			type: 'button',
			tabindex: cell.value === this.#focusedValue() ? 0 : -1,
			'aria-label': label,
			'aria-pressed': cell.selected,
			'aria-current': cell.current ? 'date' : undefined,
			'aria-disabled': cell.disabled,
			'data-value': cell.value,
			'data-selected': dataFlag(cell.selected),
			'data-today': dataFlag(cell.current),
			'data-disabled': dataFlag(cell.disabled),
			onclick: () => this.#pick(cell),
			onkeydown: (event: KeyboardEvent) =>
				this.view === 'year' ? this.#onYearKeydown(event) : this.#onMonthKeydown(event),
			onfocus: () => {
				if (this.view === 'year') this.focusedYear = cell.value;
				else this.focusedMonth = cell.value;
			},
			...interactionProps
		};
	}

	gridProps(): ElementProps {
		const { labels } = this.#options();
		return {
			role: 'grid',
			'aria-label': this.view === 'year' ? labels.chooseYear : labels.chooseMonth
		};
	}

	setRoot(element: HTMLElement): void {
		this.#root = element;
	}
}
