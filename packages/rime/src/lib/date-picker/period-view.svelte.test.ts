import { afterEach, expect, test, vi } from 'vitest';
import { PeriodView, type PeriodViewOptions } from './period-view.svelte';

const labels = {
	chooseYear: 'Choose year',
	chooseMonth: 'Choose month',
	previousYear: 'Previous year',
	nextYear: 'Next year'
};

function setup(overrides: Partial<PeriodViewOptions> = {}): PeriodView {
	const options: PeriodViewOptions = {
		locale: 'en-US',
		anchor: () => null,
		visibleMonth: () => '1986-05-01',
		rtl: () => false,
		labels,
		onPickMonth: vi.fn(),
		...overrides
	};
	let view!: PeriodView;
	$effect.root(() => {
		view = new PeriodView(() => options);
	});
	return view;
}

function press(view: PeriodView, key: string, init: KeyboardEventInit = {}): void {
	const cell = view.rows.flat().find((c) => c.value === (view.view === 'year' ? view.focusedYear : view.focusedMonth));
	view.cellProps(cell!).onkeydown(new KeyboardEvent('keydown', { key, ...init }));
}

function cell(view: PeriodView, value: number) {
	return view.rows.flat().find((c) => c.value === value)!;
}

afterEach(() => vi.useRealTimers());

test('year bounds default to 120 years either side of today', () => {
	vi.setSystemTime(new Date(2026, 11, 1));
	expect(setup().yearBounds).toEqual({ first: 1906, last: 2146 });
	expect(setup({ min: '1950-06-01', max: '2026-12-01' }).yearBounds).toEqual({ first: 1950, last: 2026 });
});

test('min and max in one year leave one year and partial months', () => {
	const view = setup({ min: '2026-03-10', max: '2026-09-20', visibleMonth: () => '2026-05-01' });
	view.openYears();
	expect(view.rows.flat().map((c) => c.value)).toEqual([2026]);
	view.openMonths(2026);
	expect(view.rows.flat().filter((c) => c.disabled).map((c) => c.value)).toEqual([0, 1, 9, 10, 11]);
});

test('the year grid has 4 columns and the month grid 3', () => {
	const view = setup({ min: '2000-01-01', max: '2009-12-31', visibleMonth: () => '2005-05-01' });
	view.openYears();
	expect(view.rows.map((r) => r.length)).toEqual([4, 4, 2]);
	view.openMonths(2005);
	expect(view.rows.map((r) => r.length)).toEqual([3, 3, 3, 3]);
});

test('the day view has no rows', () => {
	expect(setup().rows).toEqual([]);
});

test.each([
	['ArrowRight', {}, 1987],
	['ArrowLeft', {}, 1985],
	['ArrowDown', {}, 1990],
	['ArrowUp', {}, 1982],
	['PageDown', {}, 2006],
	['PageUp', {}, 1966]
])('year view %s moves to %s', (key, init, year) => {
	const view = setup();
	view.openYears();
	press(view, key, init);
	expect(view.focusedYear).toBe(year);
});

test('RTL flips Left and Right', () => {
	const view = setup({ rtl: () => true });
	view.openYears();
	press(view, 'ArrowRight');
	expect(view.focusedYear).toBe(1985);
	press(view, 'ArrowLeft');
	expect(view.focusedYear).toBe(1986);
});

test.each([
	['ArrowRight', 3],
	['ArrowLeft', 1],
	['ArrowDown', 5],
	['ArrowUp', 2]
])('month view %s from March moves to %s', (key, month) => {
	const view = setup({ visibleMonth: () => '1986-03-01' });
	view.openYears();
	view.openMonths(1986);
	press(view, key);
	expect(view.focusedMonth).toBe(month);
});

test('month view PageUp and PageDown step the year and keep the month', () => {
	const view = setup({ visibleMonth: () => '1986-03-01' });
	view.openYears();
	view.openMonths(1986);
	press(view, 'PageDown');
	expect([view.focusedYear, view.focusedMonth]).toEqual([1987, 2]);
	press(view, 'PageUp');
	expect([view.focusedYear, view.focusedMonth]).toEqual([1986, 2]);
});

test('movement stops at the year bounds and inside the year', () => {
	const view = setup({ min: '2000-01-01', max: '2009-12-31', visibleMonth: () => '2008-12-01' });
	view.openYears();
	press(view, 'PageDown');
	expect(view.focusedYear).toBe(2009);
	press(view, 'ArrowRight');
	expect(view.focusedYear).toBe(2009);
	view.openMonths(2009);
	press(view, 'ArrowRight');
	expect(view.focusedMonth).toBe(11);
	press(view, 'PageDown');
	expect(view.focusedYear).toBe(2009);
});

test('Home and End go to the row start and end', () => {
	const view = setup({ min: '1984-01-01', visibleMonth: () => '1986-05-01' });
	view.openYears();
	press(view, 'Home');
	expect(view.focusedYear).toBe(1984);
	press(view, 'End');
	expect(view.focusedYear).toBe(1987);
	view.openMonths(1986);
	press(view, 'End');
	expect(view.focusedMonth).toBe(5);
	press(view, 'Home');
	expect(view.focusedMonth).toBe(3);
});

test('picking a year opens its months; picking a month calls onPickMonth and returns to days', () => {
	const onPickMonth = vi.fn();
	const view = setup({ onPickMonth });
	view.openYears();
	view.cellProps(cell(view, 1990)).onclick();
	expect(view.view).toBe('month');
	expect(view.focusedYear).toBe(1990);
	view.cellProps(cell(view, 2)).onclick();
	expect(view.view).toBe('day');
	expect(onPickMonth).toHaveBeenCalledExactlyOnceWith('1990-03-01');
});

test('disabled cells are focusable but not pickable', () => {
	const onPickMonth = vi.fn();
	const view = setup({ min: '1986-06-01', onPickMonth });
	view.openYears();
	view.openMonths(1986);
	const january = cell(view, 0);
	expect(view.cellProps(january)['aria-disabled']).toBe(true);
	view.cellProps(january).onfocus();
	expect(view.focusedMonth).toBe(0);
	view.cellProps(january).onclick();
	expect(view.view).toBe('month');
	expect(onPickMonth).not.toHaveBeenCalled();
});

test('back steps month → year → day, then returns false', () => {
	const onPickMonth = vi.fn();
	const view = setup({ onPickMonth });
	view.openYears();
	view.openMonths(1990);
	expect(view.back()).toBe(true);
	expect(view.view).toBe('year');
	expect(view.back()).toBe(true);
	expect(view.view).toBe('day');
	expect(onPickMonth).toHaveBeenCalledExactlyOnceWith('1986-05-01');
	expect(view.back()).toBe(false);
});

test('openYears focuses the visible month year, and reset returns to days', () => {
	const view = setup({ visibleMonth: () => '1975-08-01' });
	view.openYears();
	expect([view.view, view.focusedYear, view.focusedMonth]).toEqual(['year', 1975, 7]);
	view.reset();
	expect(view.view).toBe('day');
});

test('selected follows the anchor and current follows today', () => {
	vi.setSystemTime(new Date(2026, 11, 1));
	const view = setup({ anchor: () => '1986-03-14', visibleMonth: () => '1986-03-01' });
	view.openYears();
	expect(cell(view, 1986)).toMatchObject({ selected: true, current: false, label: '1986' });
	expect(cell(view, 2026)).toMatchObject({ selected: false, current: true });
	view.openMonths(1986);
	expect(cell(view, 2)).toMatchObject({ selected: true, label: 'March' });
	expect(cell(view, 3).selected).toBe(false);
	view.openMonths(2026);
	expect(cell(view, 11).current).toBe(true);
	expect(cell(view, 2).selected).toBe(false);
});

test('cell and grid props carry the accessible names and state attributes', () => {
	const view = setup({ anchor: () => '1986-03-14', visibleMonth: () => '1986-03-01' });
	view.openYears();
	expect(view.gridProps()).toMatchObject({ role: 'grid', 'aria-label': 'Choose year' });
	expect(view.cellProps(cell(view, 1986))).toMatchObject({
		type: 'button',
		tabindex: 0,
		'aria-label': '1986',
		'aria-pressed': true,
		'data-selected': '',
		'data-value': 1986
	});
	expect(view.cellProps(cell(view, 1987)).tabindex).toBe(-1);
	view.openMonths(1986);
	expect(view.gridProps()['aria-label']).toBe('Choose month');
	expect(view.cellProps(cell(view, 2))['aria-label']).toBe('March 1986');
});

test('titles: the year range, then the year', () => {
	const view = setup({ min: '1950-01-01', max: '2026-12-01' });
	view.openYears();
	expect(view.title).toBe('1950 – 2026');
	view.openMonths(1986);
	expect(view.title).toBe('1986');
});

test('with only one bound, the other is 120 years from it', () => {
	vi.setSystemTime(new Date(2026, 11, 1));
	expect(setup({ max: '1899-12-31' }).yearBounds).toEqual({ first: 1779, last: 1899 });
	expect(setup({ min: '2200-01-01' }).yearBounds).toEqual({ first: 2200, last: 2320 });
	expect(setup({ min: '1950-01-01' }).yearBounds).toEqual({ first: 1950, last: 2146 });
});
