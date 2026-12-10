import axe from 'axe-core';
import { tick } from 'svelte';
import { expect, test, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import ControlledSwitchFixture from './fixtures/ControlledSwitchFixture.svelte';
import FormAttributeFixture from './fixtures/FormAttributeFixture.svelte';
import FormSwitchFixture from './fixtures/FormSwitchFixture.svelte';
import LabelLinkFixture from './fixtures/LabelLinkFixture.svelte';
import LabelSnippetFixture from './fixtures/LabelSnippetFixture.svelte';
import LateFormFixture from './fixtures/LateFormFixture.svelte';
import RevertOnFailFixture from './fixtures/RevertOnFailFixture.svelte';
import SubmitButtonFixture from './fixtures/SubmitButtonFixture.svelte';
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
	expect(button().hasAttribute('data-focus')).toBe(false);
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

test('with bind:checked, setting the value back after a failed save reverts the switch', async () => {
	const save = vi.fn(() => Promise.reject(new Error('offline')));
	await render(RevertOnFailFixture, { save });
	await sw().click();
	expect(save).toHaveBeenCalledWith(true);
	await expect.element(sw()).toHaveAttribute('aria-checked', 'false');
});

test('clicking a link inside the label neither toggles nor focuses the switch', async () => {
	await render(LabelLinkFixture);
	await page.getByRole('link', { name: 'terms' }).click();
	await expect.element(page.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
	expect(document.activeElement).not.toBe(button());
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

const form = () => document.querySelector('form')!;
const formData = () => Object.fromEntries(new FormData(form()));

test('form data has the value only while on', async () => {
	await render(FormSwitchFixture, { name: 'wifi' });
	expect(formData()).toEqual({});
	await sw().click();
	expect(formData()).toEqual({ wifi: 'on' });
	await sw().click();
	expect(formData()).toEqual({});
});

test('a custom value is submitted', async () => {
	await render(FormSwitchFixture, { name: 'wifi', value: 'yes', checked: true });
	expect(formData()).toEqual({ wifi: 'yes' });
});

test('a toggle fires bubbling input then change from the hidden input', async () => {
	await render(FormSwitchFixture, { name: 'wifi' });
	const log: string[] = [];
	for (const type of ['input', 'change']) {
		form().addEventListener(type, (event) => log.push(`${type}:${(event.target as HTMLInputElement).name}`));
	}
	await sw().click();
	expect(log).toEqual(['input:wifi', 'change:wifi']);
});

test('a form reset restores the checked state from mount', async () => {
	await render(FormSwitchFixture, { name: 'wifi', checked: true });
	await sw().click();
	await expect.element(sw()).toHaveAttribute('aria-checked', 'false');
	form().reset();
	await expect.element(sw()).toHaveAttribute('aria-checked', 'true');
	expect(formData()).toEqual({ wifi: 'on' });
});

const addResetButton = () => {
	const resetButton = form().appendChild(document.createElement('button'));
	resetButton.type = 'reset';
	resetButton.textContent = 'Reset';
};

test('a reset cancelled by a form handler leaves the switch as it is', async () => {
	await render(FormSwitchFixture, { name: 'wifi', checked: true });
	addResetButton();
	form().addEventListener('reset', (event) => event.preventDefault());
	await sw().click();
	await page.getByRole('button', { name: 'Reset' }).click();
	form().reset();
	await tick();
	await expect.element(sw()).toHaveAttribute('aria-checked', 'false');
});

test('a reset still restores the switch when a form handler stops propagation', async () => {
	await render(FormSwitchFixture, { name: 'wifi', checked: true });
	addResetButton();
	form().addEventListener('reset', (event) => event.stopPropagation());
	await sw().click();
	await page.getByRole('button', { name: 'Reset' }).click();
	await expect.element(sw()).toHaveAttribute('aria-checked', 'true');
});

test('a switch outside its form joins it through the form attribute', async () => {
	await render(FormAttributeFixture, { checked: true });
	expect(formData()).toEqual({ wifi: 'on' });
	const submit = vi.fn((event: Event) => event.preventDefault());
	form().addEventListener('submit', submit);
	button().focus();
	await userEvent.keyboard('{Enter}');
	expect(submit).toHaveBeenCalledTimes(1);
	await expect.element(sw()).toHaveAttribute('aria-checked', 'true');
});

test('disabled blocks click, Space and label, and renders no hidden input', async () => {
	const onchange = vi.fn();
	await render(FormSwitchFixture, { name: 'wifi', checked: true, disabled: true, onchange });
	// Playwright refuses to click a disabled control or its label, so these are DOM clicks.
	button().click();
	document.querySelector('label')!.click();
	button().focus();
	await userEvent.keyboard(' ');
	await expect.element(sw()).toHaveAttribute('aria-checked', 'true');
	expect(onchange).not.toHaveBeenCalled();
	expect(document.querySelector('input[name="wifi"]')).toBeNull();
});

test('disabled sets data-disabled on root, button, label and description', async () => {
	await render(FormSwitchFixture, { disabled: true });
	const root = button().parentElement!;
	const parts = [root, button(), document.querySelector('label')!, document.getElementById('wifi-description')!];
	expect(parts.map((element) => element.hasAttribute('data-disabled'))).toEqual([true, true, true, true]);
});

test('a form reset reaches a switch joined through the form attribute', async () => {
	await render(FormAttributeFixture, { checked: true });
	await sw().click();
	form().reset();
	await expect.element(sw()).toHaveAttribute('aria-checked', 'true');
});

test('a form reset reaches a switch whose form renders after it', async () => {
	const { rerender } = await render(LateFormFixture);
	await rerender({ showForm: true });
	await sw().click();
	document.querySelector<HTMLFormElement>('#settings')!.reset();
	await expect.element(sw()).toHaveAttribute('aria-checked', 'true');
});

test('a form reset follows the form attribute when it changes', async () => {
	const { rerender } = await render(LateFormFixture, { showForm: true });
	await rerender({ formId: 'other' });
	await sw().click();
	document.querySelector<HTMLFormElement>('#settings')!.reset();
	await expect.element(sw()).toHaveAttribute('aria-checked', 'false');
	document.querySelector<HTMLFormElement>('#other')!.reset();
	await expect.element(sw()).toHaveAttribute('aria-checked', 'true');
});

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

test('data-checked follows the state on root, button, thumb, label and description', async () => {
	await render(FormSwitchFixture);
	const parts = () => [
		button().parentElement!,
		button(),
		button().querySelector('span')!,
		document.querySelector('label')!,
		document.getElementById('wifi-description')!
	];
	expect(parts().map((element) => element.hasAttribute('data-checked'))).toEqual([false, false, false, false, false]);
	await sw().click();
	expect(parts().map((element) => element.hasAttribute('data-checked'))).toEqual([true, true, true, true, true]);
});

test('hover and press set data-hover and data-active', async () => {
	await render(FormSwitchFixture);
	await userEvent.hover(sw());
	await expect.element(sw()).toHaveAttribute('data-hover');
	button().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
	expect(button().hasAttribute('data-active')).toBe(true);
});

test('keyboard focus sets data-focus', async () => {
	await render(FormSwitchFixture);
	// WebKit, like Safari on macOS, tabs to buttons only with Option held.
	await userEvent.keyboard(server.browser === 'webkit' ? '{Alt>}{Tab}{/Alt}' : '{Tab}');
	await expect.element(sw()).toHaveFocus();
	await expect.element(sw()).toHaveAttribute('data-focus');
});

test('a mouse click does not set data-focus', async () => {
	await render(FormSwitchFixture);
	await sw().click();
	await expect.element(sw()).toHaveAttribute('aria-checked', 'true');
	await expect.element(sw()).not.toHaveAttribute('data-focus');
});

test('data-changing is set by a toggle and cleared two frames later, never on first render', async () => {
	await render(FormSwitchFixture);
	const changing = () => [button().parentElement!, button()].map((element) => element.hasAttribute('data-changing'));
	expect(changing()).toEqual([false, false]);
	button().click();
	await tick();
	expect(changing()).toEqual([true, true]);
	await nextFrame();
	await tick();
	expect(changing()).toEqual([true, true]);
	await nextFrame();
	await tick();
	expect(changing()).toEqual([false, false]);
});

test('autofocus focuses the switch on mount and sets data-autofocus', async () => {
	await render(FormSwitchFixture, { autofocus: true });
	expect(document.activeElement).toBe(button());
	expect(button().hasAttribute('data-autofocus')).toBe(true);
});

test('Enter submits through the form default button, as implicit submission does', async () => {
	await render(SubmitButtonFixture);
	const submitters: (HTMLElement | null)[] = [];
	document.querySelector('form')!.addEventListener('submit', (event) => {
		event.preventDefault();
		submitters.push(event.submitter);
	});
	button().focus();
	await userEvent.keyboard('{Enter}');
	expect(submitters).toEqual([page.getByRole('button', { name: 'Save' }).element()]);
});

test('Enter does not submit while the default button is disabled', async () => {
	await render(SubmitButtonFixture, { saveDisabled: true });
	const submit = vi.fn((event: Event) => event.preventDefault());
	document.querySelector('form')!.addEventListener('submit', submit);
	button().focus();
	await userEvent.keyboard('{Enter}');
	expect(submit).not.toHaveBeenCalled();
});
