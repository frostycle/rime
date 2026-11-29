import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import DateRangePicker from './DateRangePicker.svelte';
import RangeFixture from './fixtures/RangeFixture.svelte';

const open = () => page.getByRole('button', { name: 'Choose' }).click();
const day = (date: string) => page.getByRole('button', { name: new RegExp(date) });

beforeEach(() => {
	vi.setSystemTime(new Date(2026, 9, 15));
});
afterEach(() => {
	vi.useRealTimers();
});

test('two clicks commit once, in click order or reversed', async () => {
	const onchange = vi.fn();
	await render(RangeFixture, { onchange });
	await open();
	await day('October 25, 2026').click();
	expect(onchange).not.toHaveBeenCalled();
	await day('October 20, 2026').click();
	expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-10-20', end: '2026-10-25' });
	await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
});

test('the default label formats the range', async () => {
	await render(DateRangePicker, { value: { start: '2026-10-01', end: '2026-10-31' } });
	await expect.element(page.getByRole('button', { name: /Oct 1\s.\s31, 2026/ })).toBeVisible();
});

test('one Space press starts a range without finishing it', async () => {
	const onchange = vi.fn();
	await render(RangeFixture, { onchange });
	await open();
	await expect.element(day('October 15, 2026')).toHaveFocus();
	await userEvent.keyboard(' ');
	await expect.element(day('October 15, 2026')).toHaveAttribute('data-range-start');
	expect(onchange).not.toHaveBeenCalled();
	await userEvent.keyboard('{ArrowRight}');
	await userEvent.keyboard(' ');
	expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-10-15', end: '2026-10-16' });
});

test('hover previews days between the start and the pointer', async () => {
	await render(RangeFixture);
	await open();
	await day('October 20, 2026').click();
	await day('October 23, 2026').hover();
	await expect.element(day('October 22, 2026')).toHaveAttribute('data-preview');
});

test('dismissing mid-selection keeps the previous value', async () => {
	const initial = { start: '2026-10-01', end: '2026-10-02' };
	await render(RangeFixture, { value: initial });
	await page.getByRole('button', { name: /Oct 1/ }).click();
	await day('October 20, 2026').click();
	await userEvent.keyboard('{Escape}');
	await expect.element(page.getByTestId('value')).toHaveTextContent('2026-10-01..2026-10-02');
});

test('reopening after a dismissal starts a fresh range', async () => {
	await render(RangeFixture);
	await open();
	await day('October 20, 2026').click();
	await userEvent.keyboard('{Escape}');
	await open();
	await expect.element(day('October 20, 2026')).not.toHaveAttribute('data-range-start');
});

test('a parent value change discards the pending selection and keeps the popup open', async () => {
	const { rerender } = await render(RangeFixture, { value: { start: '2026-10-01', end: '2026-10-02' } });
	await page.getByRole('button', { name: /Oct 1/ }).click();
	await day('October 20, 2026').click();
	await rerender({ value: { start: '2026-10-05', end: '2026-10-06' } });
	await expect.element(page.getByRole('dialog')).toBeVisible();
	await expect.element(day('October 5, 2026')).toHaveAttribute('data-range-start');
	await expect.element(day('October 20, 2026')).not.toHaveAttribute('data-range-start');
});

test('maxDays disables dates beyond the limit after the first click', async () => {
	await render(RangeFixture, { maxDays: 3 });
	await open();
	await day('October 15, 2026').click();
	await expect.element(day('October 18, 2026')).toHaveAttribute('aria-disabled', 'true');
	await expect.element(day('October 17, 2026')).not.toHaveAttribute('aria-disabled', 'true');
});

test('a preset breaking maxDays is disabled, and a valid one commits', async () => {
	const onchange = vi.fn();
	const presets = [
		{ label: 'Long', value: () => ({ start: '2026-10-01', end: '2026-10-31' }) },
		{ label: 'Short', value: () => ({ start: '2026-10-01', end: '2026-10-02' }) }
	];
	await render(RangeFixture, { maxDays: 3, presets, onchange });
	await open();
	await expect.element(page.getByRole('button', { name: 'Long' })).toBeDisabled();
	await page.getByRole('button', { name: 'Short' }).click();
	expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-10-01', end: '2026-10-02' });
});

test('clear from the trigger snippet fires onchange with null', async () => {
	const onchange = vi.fn();
	await render(RangeFixture, { value: { start: '2026-10-01', end: '2026-10-02' }, onchange });
	await page.getByRole('button', { name: 'Clear' }).click();
	expect(onchange).toHaveBeenCalledExactlyOnceWith(null);
});

test('a reversed range value throws', async () => {
	await expect(render(DateRangePicker, { value: { start: '2026-10-25', end: '2026-10-20' } })).rejects.toThrow(/before/);
});

test('clear does nothing on a disabled picker', async () => {
	const onchange = vi.fn();
	await render(RangeFixture, { value: { start: '2026-10-01', end: '2026-10-02' }, disabled: true, onchange });
	await page.getByRole('button', { name: 'Clear' }).click();
	expect(onchange).not.toHaveBeenCalled();
	await expect.element(page.getByTestId('value')).toHaveTextContent('2026-10-01..2026-10-02');
});

test('days inside a range say so in their accessible name, and endpoints do not', async () => {
	await render(RangeFixture, { value: { start: '2026-10-01', end: '2026-10-03' } });
	await page.getByRole('button', { name: /Oct 1/ }).click();
	await expect.element(day('October 2, 2026, in selected range')).toBeVisible();
	await expect.element(day('October 3, 2026$')).toBeVisible();
});

test('a custom label translates the in-range name', async () => {
	await render(RangeFixture, { value: { start: '2026-10-01', end: '2026-10-03' }, labels: { inRange: 'dalam rentang' } });
	await page.getByRole('button', { name: /Oct 1/ }).click();
	await expect.element(day('October 2, 2026, dalam rentang')).toBeVisible();
});

test('Shift+Arrow refines the committed range without closing', async () => {
	const onchange = vi.fn();
	await render(RangeFixture, { value: { start: '2026-10-05', end: '2026-10-18' }, onchange });
	await page.getByRole('button', { name: /Oct 5/ }).click();
	await expect.element(day('October 5, 2026')).toHaveFocus();
	await userEvent.keyboard('{Shift>}{ArrowLeft}{ArrowLeft}{/Shift}');
	expect(onchange).toHaveBeenLastCalledWith({ start: '2026-10-03', end: '2026-10-18' });
	await expect.element(day('October 3, 2026')).toHaveFocus();
	await expect.element(page.getByRole('dialog')).toBeInTheDocument();
});

const field = (name: string) => page.getByRole('textbox', { name });

test('typed entry is off unless asked for', async () => {
	await render(RangeFixture, {});
	await open();
	await expect.element(field('Start date')).not.toBeInTheDocument();
});

test('typing a date in the locale format moves the calendar to it', async () => {
	await render(RangeFixture, { typedEntry: true, locale: 'en-GB' });
	await open();
	await expect.element(field('Start date')).toHaveAttribute('placeholder', 'DD/MM/YYYY');
	await field('Start date').fill('12/03/2027');
	await expect.element(page.getByRole('grid', { name: 'March 2027' })).toBeInTheDocument();
	await expect.element(field('Start date')).toHaveFocus();
});

test('Enter commits a valid typed range and closes', async () => {
	const onchange = vi.fn();
	await render(RangeFixture, { typedEntry: true, locale: 'en-GB', onchange });
	await open();
	await field('Start date').fill('05/11/2026');
	await field('End date').fill('18/11/2026');
	await userEvent.keyboard('{Enter}');
	expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-11-05', end: '2026-11-18' });
	await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
});

test('Enter on an invalid date shows an inline error and commits nothing', async () => {
	const onchange = vi.fn();
	const enterPrevented = vi.fn();
	const listening = new AbortController();
	document.addEventListener('keydown', (event) => event.key === 'Enter' && enterPrevented(event.defaultPrevented), {
		signal: listening.signal
	});
	await render(RangeFixture, { typedEntry: true, value: { start: '2026-10-05', end: '2026-10-18' }, onchange });
	await page.getByRole('button', { name: /Oct 5/ }).click();
	await field('End date').fill('02/30/2026');
	await userEvent.keyboard('{Enter}');
	await expect.element(field('End date')).toHaveAttribute('aria-invalid', 'true');
	await expect.element(field('End date')).toHaveAccessibleDescription('Enter a real date');
	await expect.element(field('End date')).toHaveFocus();
	expect(onchange).not.toHaveBeenCalled();
	listening.abort();
	expect(enterPrevented.mock.calls).toEqual([[true]]);
	await expect.element(page.getByTestId('value')).toHaveTextContent('2026-10-05..2026-10-18');
});

test('Enter rejects an end before the start, and a range outside the limits', async () => {
	const onchange = vi.fn();
	await render(RangeFixture, { typedEntry: true, max: '2026-12-31', onchange });
	await open();
	await field('Start date').fill('10/20/2026');
	await field('End date').fill('10/10/2026');
	await userEvent.keyboard('{Enter}');
	await expect.element(field('End date')).toHaveAccessibleDescription('End date is before start date');
	await field('End date').fill('01/10/2027');
	await userEvent.keyboard('{Enter}');
	await expect.element(field('End date')).toHaveAccessibleDescription('Those dates are not available');
	expect(onchange).not.toHaveBeenCalled();
});

test('the typed fields follow a range picked on the calendar', async () => {
	await render(RangeFixture, { typedEntry: true, value: { start: '2026-10-05', end: '2026-10-18' } });
	await page.getByRole('button', { name: /Oct 5/ }).click();
	await expect.element(field('End date')).toHaveValue('10/18/2026');
	await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
	await expect.element(field('Start date')).toHaveValue('10/06/2026');
});

test('an error is described on whichever field has focus', async () => {
	await render(RangeFixture, { typedEntry: true });
	await open();
	await field('Start date').fill('10/20/2026');
	await userEvent.keyboard('{Enter}');
	await expect.element(field('End date')).toHaveAttribute('aria-invalid', 'true');
	await expect.element(field('Start date')).not.toHaveAttribute('aria-invalid');
	await expect.element(field('Start date')).toHaveFocus();
	await expect.element(field('Start date')).toHaveAccessibleDescription('Enter a real date');
});

test('an unavailable start is flagged on Start, wherever Enter is pressed', async () => {
	await render(RangeFixture, { typedEntry: true, min: '2026-10-01' });
	await open();
	await field('Start date').fill('09/20/2026');
	await field('End date').fill('10/20/2026');
	await userEvent.keyboard('{Enter}');
	await expect.element(field('Start date')).toHaveAttribute('aria-invalid', 'true');
	await expect.element(field('End date')).not.toHaveAttribute('aria-invalid');
});

test('an Enter that confirms an IME composition neither commits nor validates', async () => {
	const onchange = vi.fn();
	await render(RangeFixture, { typedEntry: true, locale: 'ja-JP', onchange });
	await open();
	await field('Start date').fill('2026/03/12');
	await field('End date').fill('2026/03/20');
	const input = field('End date').element();
	input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }));
	input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true }));
	expect(onchange).not.toHaveBeenCalled();
	await expect.element(page.getByRole('dialog')).toBeInTheDocument();
});

test('a repeated failed Enter shows the error again', async () => {
	await render(RangeFixture, { typedEntry: true });
	await open();
	await field('Start date').fill('02/30/2026');
	await userEvent.keyboard('{Enter}');
	await expect.element(field('Start date')).toHaveAccessibleDescription('Enter a real date');
	await userEvent.keyboard('{Enter}');
	await expect.element(field('Start date')).toHaveAccessibleDescription('Enter a real date');
	await expect.element(field('Start date')).toHaveAttribute('aria-invalid', 'true');
});
