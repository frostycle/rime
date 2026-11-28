import axe from 'axe-core';
import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import ControlledSwitchFixture from './fixtures/ControlledSwitchFixture.svelte';
import FormSwitchFixture from './fixtures/FormSwitchFixture.svelte';
import LabelSnippetFixture from './fixtures/LabelSnippetFixture.svelte';
import Switch from './Switch.svelte';

const sw = () => page.getByRole('switch', { name: 'Wi-Fi' });
const button = () => document.querySelector<HTMLButtonElement>('button[role="switch"]')!;
const axeOptions = { rules: { region: { enabled: false } } };

test('a click toggles and reports the new state', async () => {
	const onchange = vi.fn();
	await render(FormSwitchFixture, { onchange });
	await sw().click();
	await expect.element(sw()).toHaveAttribute('aria-checked', 'true');
	await sw().click();
	await expect.element(sw()).toHaveAttribute('aria-checked', 'false');
	expect(onchange.mock.calls).toEqual([[true], [false]]);
});

test('Space toggles once, Enter submits without toggling', async () => {
	const onchange = vi.fn();
	await render(FormSwitchFixture, { onchange });
	button().focus();
	await userEvent.keyboard(' ');
	await expect.element(sw()).toHaveAttribute('aria-checked', 'true');
	expect(onchange).toHaveBeenCalledTimes(1);
	await userEvent.keyboard('{Enter}');
	await expect.element(page.getByTestId('submitted')).toHaveTextContent('1');
	await expect.element(sw()).toHaveAttribute('aria-checked', 'true');
	expect(onchange).toHaveBeenCalledTimes(1);
});

test('Enter outside a form neither toggles nor throws', async () => {
	const onchange = vi.fn();
	await render(Switch, { label: 'Wi-Fi', onchange });
	button().focus();
	await userEvent.keyboard('{Enter}');
	await expect.element(sw()).toHaveAttribute('aria-checked', 'false');
	expect(onchange).not.toHaveBeenCalled();
});

test('clicking the label toggles once and focuses the switch', async () => {
	const onchange = vi.fn();
	await render(FormSwitchFixture, { onchange });
	await page.getByText('Wi-Fi', { exact: true }).click();
	await expect.element(sw()).toHaveAttribute('aria-checked', 'true');
	expect(onchange).toHaveBeenCalledTimes(1);
	expect(document.activeElement).toBe(button());
});

test('clicking the description does nothing', async () => {
	await render(FormSwitchFixture);
	await page.getByText('Join known networks').click();
	await expect.element(sw()).toHaveAttribute('aria-checked', 'false');
});

test('the label and description name and describe the switch', async () => {
	await render(FormSwitchFixture);
	await expect.element(sw()).toHaveAccessibleDescription('Join known networks');
});

test('aria-label alone names an icon-only switch', async () => {
	await render(Switch, { 'aria-label': 'Mute' });
	await expect.element(page.getByRole('switch', { name: 'Mute' })).toBeVisible();
	expect(document.querySelector('label')).toBeNull();
});

test('setting checked from the parent updates aria-checked without onchange or form events', async () => {
	const onchange = vi.fn();
	const events: string[] = [];
	await render(ControlledSwitchFixture, { onchange });
	for (const type of ['input', 'change']) document.querySelector('form')!.addEventListener(type, () => events.push(type));
	await page.getByRole('button', { name: 'Flip' }).click();
	await expect.element(sw()).toHaveAttribute('aria-checked', 'true');
	expect(onchange).not.toHaveBeenCalled();
	expect(events).toEqual([]);
});

test('a label snippet toggles once', async () => {
	const onchange = vi.fn();
	await render(LabelSnippetFixture, { onchange });
	await page.getByText('Wi-Fi', { exact: true }).click();
	await expect.element(page.getByRole('switch', { name: 'Wi-Fi radio' })).toHaveAttribute('aria-checked', 'true');
	expect(onchange).toHaveBeenCalledTimes(1);
});

test('axe finds no violations, on and off, labelled and icon-only', async () => {
	for (const props of [{}, { checked: true }]) {
		const labelled = await render(FormSwitchFixture, props);
		expect((await axe.run(document.body, axeOptions)).violations).toEqual([]);
		labelled.unmount();
		const iconOnly = await render(Switch, { 'aria-label': 'Mute', ...props });
		expect((await axe.run(document.body, axeOptions)).violations).toEqual([]);
		iconOnly.unmount();
	}
});
