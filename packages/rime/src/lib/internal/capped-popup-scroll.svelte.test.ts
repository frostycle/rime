import { afterEach, beforeEach, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Combobox from '../combobox/Combobox.svelte';
import DropdownMenu from '../dropdown-menu/DropdownMenu.svelte';
import Select from '../select/Select.svelte';

const options = Array.from({ length: 40 }, (_, index) => ({ value: `${index}`, label: `Option ${index}` }));
const classes = { popup: 'capped' };
let style: HTMLStyleElement;

beforeEach(async () => {
	await page.viewport(640, 300);
	style = document.createElement('style');
	style.textContent = '.capped { max-height: var(--rime-available-height); overflow-y: auto; box-sizing: border-box }';
	document.head.append(style);
});

afterEach(async () => {
	style.remove();
	await page.viewport(1024, 768);
});

async function expectInsidePopup(name: string, role: 'option' | 'menuitem') {
	const item = page.getByRole(role, { name, exact: true });
	const popup = () => document.querySelector('[popover]')!.getBoundingClientRect();
	await expect.element(item).toBeInTheDocument();
	await expect.poll(() => popup().bottom).toBeLessThanOrEqual(300.5);
	await expect
		.poll(() => {
			const { top, bottom } = item.element().getBoundingClientRect();
			return top >= popup().top - 0.5 && bottom <= popup().bottom + 0.5;
		})
		.toBe(true);
}

test.each([false, true])('Select opens at a selected option far down (transition: %s)', async (transition) => {
	await render(Select, { items: options, value: '39', classes, transition });
	await page.getByRole('combobox').click();
	await expectInsidePopup('Option 39', 'option');
});

test('Select opens at its selected option again after closing', async () => {
	await render(Select, { items: options, value: '39', classes });
	for (let round = 0; round < 2; round++) {
		await page.getByRole('combobox').click();
		await expectInsidePopup('Option 39', 'option');
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
	}
});

test('Combobox opens at a selected option far down', async () => {
	await render(Combobox, { items: options, value: '39', classes });
	await page.getByRole('combobox').click();
	await userEvent.keyboard('{ArrowDown}');
	await expectInsidePopup('Option 39', 'option');
});

test('DropdownMenu opened with ArrowUp shows its last item', async () => {
	await render(DropdownMenu, { items: options.map(({ label }) => ({ label })), classes });
	(page.getByRole('button').element() as HTMLElement).focus();
	await userEvent.keyboard('{ArrowUp}');
	await expect.element(page.getByRole('menuitem', { name: 'Option 39', exact: true })).toHaveFocus();
	await expectInsidePopup('Option 39', 'menuitem');
});
