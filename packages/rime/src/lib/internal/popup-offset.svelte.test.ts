import type { Component } from 'svelte';
import { expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Combobox from '../combobox/Combobox.svelte';
import DatePicker from '../date-picker/DatePicker.svelte';
import DateRangePicker from '../date-picker/DateRangePicker.svelte';
import DropdownMenu from '../dropdown-menu/DropdownMenu.svelte';
import Select from '../select/Select.svelte';

const items = [{ value: 'id', label: 'Indonesia' }];

test.each<[string, Component<any>, Record<string, unknown>]>([
	['Select', Select, { items }],
	['Combobox', Combobox, { items }],
	['DropdownMenu', DropdownMenu, { items: [{ label: 'Edit' }] }],
	['DatePicker', DatePicker, {}],
	['DateRangePicker', DateRangePicker, {}]
])('%s passes offset to its popup', async (name, component, props) => {
	await page.viewport(1024, 768);
	await render(component, { ...props, offset: 6 });
	const trigger = document.querySelector<HTMLElement>('[aria-expanded]')!;
	if (name === 'Combobox') {
		await page.getByRole('combobox').fill('i');
	} else {
		trigger.click();
	}
	await expect.poll(() => document.querySelector('[popover]')).not.toBeNull();
	const popup = document.querySelector<HTMLElement>('[popover]')!;
	await expect
		.poll(() => popup.getBoundingClientRect().top - trigger.getBoundingClientRect().bottom)
		.toBeCloseTo(6, 0);
});
