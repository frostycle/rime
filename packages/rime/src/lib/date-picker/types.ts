import type { Snippet } from 'svelte';
import type { CalendarLabels, DayState } from './calendar.svelte.js';
import type { Weekday } from './month-grid.js';
import type { PeriodCellState, View } from './period-view.svelte.js';
import type { DateRange } from './selection.js';

export type Preset<V> = { label: string; value: () => V };

export type ResolvedPreset<V> = Preset<V> & { disabled: boolean };

export type PickerClasses = {
	trigger?: string;
	popup?: string;
	body?: string;
	month?: string;
	header?: string;
	title?: string;
	nav?: string;
	grid?: string;
	weekday?: string;
	cell?: string;
	day?: string;
	presets?: string;
	preset?: string;
	periodGrid?: string;
	periodCell?: string;
	entry?: string;
	entryField?: string;
	entryLabel?: string;
	entryInput?: string;
	entryError?: string;
};

// `any` because these are spread onto whichever element the consumer chooses, and `unknown` fails Svelte's attribute checks.
export type ElementProps = Record<string | symbol, any>;

export type TriggerSnippetArgs<V> = {
	props: ElementProps;
	label: string;
	value: V | null;
	open: boolean;
	clear: () => void;
};

export type PopupSnippetArgs = { props: ElementProps; content: Snippet };

export type HeaderSnippetArgs = {
	view: View;
	title: string;
	titleProps: ElementProps;
	previousProps: ElementProps | null;
	nextProps: ElementProps | null;
};

export type GridSnippetArgs = {
	month: string;
	weekdays: Weekday[];
	weeks: (string | null)[][];
	props: ElementProps;
	renderDay: Snippet<[string]>;
};

export type DaySnippetArgs = DayState & { props: ElementProps };

export type PeriodGridSnippetArgs = {
	view: 'year' | 'month';
	rows: PeriodCellState[][];
	props: ElementProps;
	renderCell: Snippet<[PeriodCellState]>;
};

export type PeriodCellSnippetArgs = PeriodCellState & { props: ElementProps };

export type PresetListSnippetArgs<V> = {
	presets: ResolvedPreset<V>[];
	select: (preset: Preset<V>) => void;
};

export type CommonPickerProps<V> = {
	value?: V | null;
	onchange?: (value: V | null) => void;
	min?: string;
	max?: string;
	isDateDisabled?: (date: string) => boolean;
	months?: number;
	presets?: Preset<V>[];
	locale?: string;
	weekStartsOn?: number;
	startView?: 'day' | 'year';
	labels?: Partial<CalendarLabels>;
	disabled?: boolean;
	required?: boolean;
	offset?: number;
	transition?: boolean;
	classes?: PickerClasses;
	trigger?: Snippet<[TriggerSnippetArgs<V>]>;
	popup?: Snippet<[PopupSnippetArgs]>;
	header?: Snippet<[HeaderSnippetArgs]>;
	grid?: Snippet<[GridSnippetArgs]>;
	day?: Snippet<[DaySnippetArgs]>;
	periodGrid?: Snippet<[PeriodGridSnippetArgs]>;
	periodCell?: Snippet<[PeriodCellSnippetArgs]>;
	presetList?: Snippet<[PresetListSnippetArgs<V>]>;
};

export type DatePickerProps = CommonPickerProps<string> & { name?: string };

export type RangeEntryLabels = {
	start: string;
	end: string;
	invalidDate: string;
	endBeforeStart: string;
	unavailable: string;
};

export type DateRangePickerProps = Omit<CommonPickerProps<DateRange>, 'labels'> & {
	labels?: Partial<CalendarLabels & RangeEntryLabels>;
	typedEntry?: boolean;
	minDays?: number;
	maxDays?: number;
	startName?: string;
	endName?: string;
};
