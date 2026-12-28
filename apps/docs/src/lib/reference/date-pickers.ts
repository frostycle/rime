import type { DatePickerProps, DateRangePickerProps } from '@frostycle/rime/date-picker';
import type { ComponentReference } from './types.js';

const triggerAttributes = 'data-open, data-disabled, data-invalid, data-hover, data-focus, data-active';

export const datePickers: ComponentReference<DatePickerProps & DateRangePickerProps> = {
	props: {
		value: {
			type: 'string | null, or { start, end } | null',
			notes: 'Bindable. Malformed values and reversed ranges throw.',
			appliesTo: 'both'
		},
		onchange: {
			type: '(value) => void',
			notes: 'Fires on user commits and clear, not when the parent sets value.',
			appliesTo: 'both'
		},
		min: { type: 'string', notes: 'Inclusive.', appliesTo: 'both' },
		max: { type: 'string', notes: 'Inclusive.', appliesTo: 'both' },
		isDateDisabled: {
			type: '(date: string) => boolean',
			notes: 'A range may span disabled dates; only its endpoints are checked.',
			appliesTo: 'both'
		},
		minDays: { type: 'number', notes: 'Length counting both endpoints.', appliesTo: 'range' },
		maxDays: { type: 'number', notes: 'Length counting both endpoints.', appliesTo: 'range' },
		months: { type: 'number', default: '1', notes: '', appliesTo: 'both' },
		presets: {
			type: '{ label, value: () => V }[]',
			notes: 'Commit on click. Disabled when the result breaks the constraints.',
			appliesTo: 'both'
		},
		locale: { type: 'string', default: 'en-US', notes: '', appliesTo: 'both' },
		weekStartsOn: {
			type: '0 to 6',
			default: 'from the locale, otherwise Sunday',
			notes: '',
			appliesTo: 'both'
		},
		startView: {
			type: "'day' | 'year'",
			default: "'day'",
			notes:
				"Where the popup opens. 'year' suits a birthdate: years, then months, then days. The month title opens the years in either case. Picking a year or month only moves the calendar; the value changes when a day is picked.",
			appliesTo: 'both'
		},
		labels: {
			type: '{ previousMonth, nextMonth, dialog, inRange, chooseYear, chooseMonth, previousYear, nextYear }; range adds { start, end, invalidDate, endBeforeStart, unavailable }',
			notes:
				'Accessible names. dialog also labels the default trigger when empty; inRange is appended to the name of days inside a range. chooseYear starts the name of the title button and names the year grid; chooseMonth names the month grid; previousYear and nextYear name the arrows in the month view. The range-only labels name the typed fields and their errors.',
			appliesTo: 'both'
		},
		typedEntry: {
			type: 'boolean',
			default: 'false',
			notes:
				"Adds Start and End text fields above the calendar, typed in the locale's numeric order (DD/MM/YYYY for en-GB). A real typed date brings the calendar to it. Eight unseparated digits also work, for phone keypads without a separator. Full-width and Arabic-Indic digits are read as well, and an Enter that confirms an IME composition is ignored. Enter commits a valid range; an invalid date, a reversed range or one outside the constraints shows an inline error, keeps focus and commits nothing. Enter never submits the surrounding form.",
			appliesTo: 'range'
		},
		disabled: { type: 'boolean', notes: 'Renders no hidden inputs.', appliesTo: 'both' },
		required: {
			type: 'boolean',
			default: 'false',
			notes:
				"Blocks form submit while no date or range is chosen, with the browser's own message. Adds aria-invalid and data-invalid to the trigger once a validity check fails: a blocked submit, or a checkValidity() or reportValidity() call. A range counts as chosen only once both ends are. The trigger is a button, which cannot carry aria-required, so say in its label that the field is required.",
			appliesTo: 'both'
		},
		offset: {
			type: 'number',
			default: '0',
			notes: 'Gap in pixels between the trigger and the popup, kept when the popup flips to the other side.',
			appliesTo: 'both'
		},
		transition: {
			type: 'boolean',
			default: 'false',
			notes: 'Keeps the popup mounted through its CSS transition.',
			appliesTo: 'both'
		},
		name: { type: 'string', notes: 'Renders a hidden input. A pick or clear that changes an input fires bubbling input then change from it.', appliesTo: 'single' },
		startName: {
			type: 'string',
			notes: 'Renders two hidden inputs with endName, for ?from=…&to=… filter forms. A pick or clear that changes an input fires bubbling input then change from it.',
			appliesTo: 'range'
		},
		endName: {
			type: 'string',
			notes: 'Renders two hidden inputs with startName, for ?from=…&to=… filter forms. A pick or clear that changes an input fires bubbling input then change from it.',
			appliesTo: 'range'
		},
		classes: {
			type: '{ trigger, popup, body, month, header, title, nav, grid, weekday, cell, day, presets, preset, periodGrid, periodCell, entry, entryField, entryLabel, entryInput, entryError }',
			notes: 'Classes for default-rendered elements. The entry classes apply with typedEntry; entryInput carries data-invalid while its field is in error. The entryError element stays in the page while empty, so its live region is announced; hide it visually with a style such as empty:hidden, not the hidden attribute.',
			appliesTo: 'both'
		},
		trigger: { args: 'props, label, value, open, clear' },
		popup: { args: 'props, content', notes: 'Render content for the default body.' },
		header: {
			args: 'view, title, titleProps, previousProps, nextProps',
			notes:
				"Rendered per month in the day view, once in the year and month views. Spread titleProps onto a <button>: it always carries type 'button', and opens the years except in the year view, where it has no action. In the day view previousProps is null except on the first month, nextProps except on the last; in the month view they step a year; in the year view both are null."
		},
		grid: {
			args: 'month, weekdays, weeks, props, renderDay',
			notes:
				'Rendered per month. weeks holds null outside that month. Call {@render renderDay(date)} for each date.'
		},
		day: {
			args: 'date, dayNumber, props, selected, inRange, rangeStart, rangeEnd, preview, isToday, disabled',
			notes: 'Spread props onto a <button>: Enter and Space rely on its native click.'
		},
		periodGrid: {
			args: 'view, rows, props, renderCell',
			notes:
				"Replaces the year or month grid. view is 'year' or 'month'. Call {@render renderCell(cell)} for each cell in rows. Making the year grid scroll is up to your styles; the focused year is scrolled into view when the grid opens."
		},
		periodCell: {
			args: 'value, label, selected, current, disabled, props',
			notes: 'value is the year, or the month from 0 to 11. Spread props onto a <button>.'
		},
		presetList: { args: 'presets, select', notes: 'Each preset carries disabled.' }
	},
	keyboard: [
		{
			keys: 'Left, Right',
			action: 'Previous or next day. Reversed in right-to-left layouts'
		},
		{ keys: 'Up, Down', action: 'Same weekday in the previous or next week' },
		{ keys: 'Home, End', action: 'First or last day of the week' },
		{
			keys: 'PageUp, PageDown',
			action:
				'Same date in the previous or next month. Year view: twenty years. Month view: the same month in the previous or next year'
		},
		{ keys: 'Shift + PageUp, PageDown', action: 'Same date in the previous or next year' },
		{
			keys: 'Shift + Arrow',
			action: 'DateRangePicker, on a range endpoint: move that endpoint a day or a week and apply it, leaving the popup open'
		},
		{ keys: 'Enter, Space', action: 'Pick the focused day' },
		{
			keys: 'Left, Right, Up, Down',
			action: 'Year view: a year, or a row of four. Month view: a month, or a row of three, within the year'
		},
		{
			keys: 'Escape',
			action: 'Month view: back to the years. Year view: back to the days. Day view: close and return focus to the trigger'
		},
		{ keys: 'Tab', action: 'Move through the popup. Moving focus out of it closes it' }
	],
	attributes: [
		{ element: 'Trigger', attributes: triggerAttributes },
		{
			element: 'Popup',
			attributes: "data-open and data-view ('day', 'year' or 'month'), plus data-closed, data-enter and data-leave with transition, and the CSS variables --rime-trigger-width and --rime-available-height"
		},
		{
			element: 'Year and month cells',
			attributes: 'data-selected, data-today, data-disabled, data-hover, data-focus, data-active'
		},
		{
			element: 'Day',
			attributes:
				'data-selected, data-in-range, data-range-start, data-range-end, data-preview, data-today, data-disabled, data-hover, data-focus, data-active'
		},
		{
			element: 'Previous, next, default presets',
			attributes: 'data-hover, data-focus, data-active'
		}
	]
};
