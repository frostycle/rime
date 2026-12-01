import axe from 'axe-core';
import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import DatePicker from './DatePicker.svelte';
import DateRangePicker from './DateRangePicker.svelte';
import ModalDialogFixture from './fixtures/ModalDialogFixture.svelte';

const dialog = page.getByRole('dialog');
const yearGrid = page.getByRole('grid', { name: 'Choose year' });
const monthGrid = page.getByRole('grid', { name: 'Choose month' });

function year(value: number) {
	return page.getByRole('button', { name: String(value), exact: true });
}

async function openYears(trigger: string, title: string) {
	await page.getByRole('button', { name: trigger }).click();
	await page.getByRole('button', { name: `Choose year, ${title}` }).click();
	await expect.element(yearGrid).toBeVisible();
}

test('title opens years, a year opens months, a month returns to days', async () => {
	await render(DatePicker, { value: '2026-05-14' });
	await openYears('May 14, 2026', 'May 2026');
	await expect.element(year(2026)).toHaveFocus();
	await year(1986).click();
	await expect.element(monthGrid).toBeVisible();
	await page.getByRole('button', { name: 'March 1986' }).click();
	await expect.element(page.getByRole('grid', { name: 'March 1986' })).toBeVisible();
	await expect.element(page.getByRole('button', { name: /March 14, 1986/ })).toHaveFocus();
});

test('picking a year or month never changes the value', async () => {
	const onchange = vi.fn();
	await render(DatePicker, { value: '2026-05-14', onchange, name: 'dob' });
	await openYears('May 14, 2026', 'May 2026');
	await year(1986).click();
	await page.getByRole('button', { name: 'March 1986' }).click();
	expect(onchange).not.toHaveBeenCalled();
	expect(document.querySelector<HTMLInputElement>('input[name="dob"]')!.value).toBe('2026-05-14');
	await page.getByRole('button', { name: /March 20, 1986/ }).click();
	expect(onchange).toHaveBeenCalledExactlyOnceWith('1986-03-20');
});

test('startView year opens on the years, with and without a value', async () => {
	await render(DatePicker, { value: '1986-03-14', startView: 'year' });
	await page.getByRole('button', { name: 'Mar 14, 1986' }).click();
	await expect.element(yearGrid).toBeVisible();
	await expect.element(year(1986)).toHaveFocus();
	await expect.element(year(1986)).toHaveAttribute('aria-pressed', 'true');
});

test('startView year with no value focuses the current year', async () => {
	await render(DatePicker, {
		value: null,
		startView: 'year',
		max: '2026-12-01'
	});
	await page.getByRole('button', { name: 'Choose date' }).click();
	const thisYear = Math.min(new Date().getFullYear(), 2026);
	await expect.element(year(thisYear)).toHaveFocus();
});

test('Escape steps back month → year → day, then closes', async () => {
	await render(DatePicker, { value: '2026-05-14' });
	await openYears('May 14, 2026', 'May 2026');
	await year(1986).click();
	await expect.element(monthGrid).toBeVisible();
	await userEvent.keyboard('{Escape}');
	await expect.element(yearGrid).toBeVisible();
	await userEvent.keyboard('{Escape}');
	await expect.element(page.getByRole('grid', { name: 'May 2026' })).toBeVisible();
	await expect.element(page.getByRole('button', { name: 'Thursday, May 14, 2026' })).toHaveFocus();
	await userEvent.keyboard('{Escape}');
	await expect.element(dialog).not.toBeInTheDocument();
});

test('Escape in the year view stays inside a modal dialog', async () => {
	await render(ModalDialogFixture);
	await openYears('Oct 15, 2026', 'October 2026');
	await userEvent.keyboard('{Escape}');
	await expect.element(page.getByRole('grid', { name: 'October 2026' })).toBeVisible();
	await expect.element(page.getByTestId('modal')).toHaveAttribute('open');
});

test('reopening after closing from the year view shows the days', async () => {
	await render(DatePicker, { value: '2026-05-14' });
	await openYears('May 14, 2026', 'May 2026');
	await page.getByRole('button', { name: 'May 14, 2026' }).click();
	await expect.element(dialog).not.toBeInTheDocument();
	await page.getByRole('button', { name: 'May 14, 2026' }).click();
	await expect.element(page.getByRole('grid', { name: 'May 2026' })).toBeVisible();
});

test('with months={2} the picked month is the first grid', async () => {
	await render(DateRangePicker, {
		value: null,
		months: 2,
		min: '2020-01-01',
		max: '2030-12-31'
	});
	await page.getByRole('button', { name: 'Choose dates' }).click();
	await page
		.getByRole('button', { name: /^Choose year, / })
		.last()
		.click();
	await expect.element(page.getByRole('grid', { name: /^[A-Z][a-z]+ \d{4}$/ })).not.toBeInTheDocument();
	await year(2028).click();
	await page.getByRole('button', { name: 'February 2028' }).click();
	await expect.element(page.getByRole('grid').first()).toHaveAccessibleName('February 2028');
	await expect.element(page.getByRole('grid').nth(1)).toHaveAccessibleName('March 2028');
});

test('month view arrows step the year', async () => {
	await render(DatePicker, { value: '2026-05-14' });
	await openYears('May 14, 2026', 'May 2026');
	await year(1986).click();
	await page.getByRole('button', { name: 'Next year' }).click();
	await expect.element(page.getByRole('button', { name: 'Choose year, 1987' })).toBeVisible();
	await page.getByRole('button', { name: 'Previous year' }).click();
	await page.getByRole('button', { name: 'Choose year, 1986' }).click();
	await expect.element(yearGrid).toBeVisible();
});

test('data-view reflects the view', async () => {
	await render(DatePicker, { value: '2026-05-14' });
	await page.getByRole('button', { name: 'May 14, 2026' }).click();
	await expect.element(dialog).toHaveAttribute('data-view', 'day');
	await page.getByRole('button', { name: 'Choose year, May 2026' }).click();
	await expect.element(dialog).toHaveAttribute('data-view', 'year');
	await year(1986).click();
	await expect.element(dialog).toHaveAttribute('data-view', 'month');
});

test('period cells take classes and expose data attributes', async () => {
	await render(DatePicker, {
		value: '2026-05-14',
		classes: { periodGrid: 'my-period-grid', periodCell: 'my-period-cell' }
	});
	await openYears('May 14, 2026', 'May 2026');
	await expect.element(yearGrid).toHaveClass('my-period-grid');
	await expect.element(year(2026)).toHaveClass('my-period-cell');
	await expect.element(year(2026)).toHaveAttribute('data-selected');
});

test.each(['year', 'month'] as const)('the %s view has no axe violations', async (view) => {
	await render(DatePicker, { value: '2026-05-14' });
	await openYears('May 14, 2026', 'May 2026');
	if (view === 'month') {
		await year(1986).click();
		await expect.element(monthGrid).toBeVisible();
	}
	const { violations } = await axe.run(document.body);
	expect(violations.map(({ id, nodes }) => ({ id, html: nodes[0].html }))).toEqual([]);
});

test('the year arrows keep focus, so they can be pressed again', async () => {
	await render(DatePicker, { value: '2026-05-14' });
	await openYears('May 14, 2026', 'May 2026');
	await year(1986).click();
	const nextYear = page.getByRole('button', { name: 'Next year' });
	(nextYear.element() as HTMLElement).focus();
	await userEvent.keyboard('{Enter}');
	await expect.element(page.getByRole('button', { name: 'Choose year, 1987' })).toBeVisible();
	await expect.element(nextYear).toHaveFocus();
	await userEvent.keyboard('{Enter}');
	await expect.element(page.getByRole('button', { name: 'Choose year, 1988' })).toBeVisible();
});

test('Escape from the years refocuses the day that was focused', async () => {
	await render(DatePicker, { value: '2026-05-14', months: 2 });
	await page.getByRole('button', { name: 'May 14, 2026' }).click();
	const juneTenth = page.getByRole('button', { name: 'Wednesday, June 10, 2026' });
	(juneTenth.element() as HTMLElement).focus();
	await page.getByRole('button', { name: 'Choose year, June 2026' }).click();
	await expect.element(yearGrid).toBeVisible();
	await userEvent.keyboard('{Escape}');
	await expect.element(juneTenth).toHaveFocus();
});

test('a view chosen while open is kept through the closing transition', async () => {
	const style = document.createElement('style');
	style.textContent = '.fade { transition: opacity 400ms linear; } .fade[data-closed] { opacity: 0; }';
	document.head.append(style);
	try {
		await render(DatePicker, { value: '2026-05-14', transition: true, classes: { popup: 'fade' } });
		await openYears('May 14, 2026', 'May 2026');
		await page.getByRole('button', { name: 'May 14, 2026' }).click();
		await expect.poll(() => document.querySelector('[popover]')?.hasAttribute('data-leave')).toBe(true);
		expect(document.querySelector('[popover]')!.getAttribute('data-view')).toBe('year');
		await expect.poll(() => document.querySelector('[popover]')).toBeNull();
		await page.getByRole('button', { name: 'May 14, 2026' }).click();
		await expect.element(dialog).toHaveAttribute('data-view', 'day');
	} finally {
		style.remove();
	}
});

test('with startView year, reopening after closing from the months focuses the value year again', async () => {
	await render(DatePicker, { value: '1986-03-14', startView: 'year' });
	const trigger = page.getByRole('button', { name: 'Mar 14, 1986' });
	await trigger.click();
	await year(1950).click();
	await expect.element(monthGrid).toBeVisible();
	await trigger.click();
	await expect.element(dialog).not.toBeInTheDocument();
	await trigger.click();
	await expect.element(yearGrid).toBeVisible();
	await expect.element(year(1986)).toHaveFocus();
	await userEvent.keyboard('{Escape}');
	await expect.element(page.getByRole('grid', { name: 'March 1986' })).toBeVisible();
});
