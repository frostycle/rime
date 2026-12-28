import { beforeEach, expect, test, vi, type Mock } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import PopoverAnchorFixture from './PopoverAnchorFixture.svelte';
import PopoverFixture from './PopoverFixture.svelte';
import type { CloseReason, Popover, PopoverOptions } from './popover.svelte.js';

const trigger = page.getByTestId('trigger');
const content = page.getByTestId('content');
const inside = page.getByTestId('inside');
const outside = page.getByTestId('outside');

let onClose: Mock<(reason: CloseReason) => void>;
let popover: Popover;

beforeEach(async () => {
	await page.viewport(1024, 768);
	onClose = vi.fn<(reason: CloseReason) => void>();
});

async function renderFixture(options?: PopoverOptions) {
	await render(PopoverFixture, { onClose, options, expose: (instance: Popover) => (popover = instance) });
}

test('clicking the trigger opens, and clicking it again closes without reopening', async () => {
	await renderFixture();
	await trigger.click();
	await expect.element(content).toBeVisible();
	await trigger.click();
	await expect.element(content).not.toBeInTheDocument();
	expect(onClose).toHaveBeenCalledExactlyOnceWith('toggle');
});

test('the trigger exposes its popup state', async () => {
	await renderFixture();
	await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
	await expect.element(trigger).not.toHaveAttribute('aria-controls');
	await trigger.click();
	await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
	await expect.element(trigger).toHaveAttribute('aria-controls', content.element().id);
});

test('Escape closes and returns focus to the trigger', async () => {
	await renderFixture();
	await trigger.click();
	await expect.element(content).toBeVisible();
	await userEvent.keyboard('{Escape}');
	expect(onClose).toHaveBeenCalledExactlyOnceWith('escape');
	await expect.element(trigger).toHaveFocus();
});

test('onEscape returning true keeps the popover open and consumes the key', async () => {
	await renderFixture({ onEscape: () => true });
	await trigger.click();
	await expect.element(content).toBeVisible();
	const seen = vi.fn();
	document.addEventListener('keydown', seen);
	await userEvent.keyboard('{Escape}');
	document.removeEventListener('keydown', seen);
	await expect.element(content).toBeVisible();
	expect(onClose).not.toHaveBeenCalled();
	expect(seen).not.toHaveBeenCalled();
});

test('onEscape returning false closes with reason escape', async () => {
	await renderFixture({ onEscape: () => false });
	await trigger.click();
	await expect.element(content).toBeVisible();
	await userEvent.keyboard('{Escape}');
	expect(onClose).toHaveBeenCalledExactlyOnceWith('escape');
});

test.each([
	['isComposing', { isComposing: true }],
	['keyCode 229', { keyCode: 229 }]
])('Escape during IME composition (%s) leaves the popup open', async (_, init) => {
	await renderFixture();
	await trigger.click();
	await expect.element(content).toBeVisible();
	const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init });
	trigger.element().dispatchEvent(event);
	expect(event.defaultPrevented).toBe(false);
	await expect.element(content).toBeVisible();
	expect(onClose).not.toHaveBeenCalled();
});

test('commit closes and returns focus to the trigger', async () => {
	await renderFixture();
	await trigger.click();
	await expect.element(content).toBeVisible();
	popover.close('commit');
	await expect.element(trigger).toHaveFocus();
	expect(onClose).toHaveBeenCalledExactlyOnceWith('commit');
});

test('clicking outside closes and leaves focus alone', async () => {
	await renderFixture();
	await trigger.click();
	await expect.element(content).toBeVisible();
	await outside.click();
	await expect.element(content).not.toBeInTheDocument();
	expect(onClose).toHaveBeenCalledExactlyOnceWith('outside');
	await expect.element(trigger).not.toHaveFocus();
});

test('tabbing out closes and does not return focus', async () => {
	await renderFixture();
	await trigger.click();
	await expect.element(content).toBeVisible();
	inside.element().focus();
	await userEvent.tab();
	await expect.element(content).not.toBeInTheDocument();
	expect(onClose).toHaveBeenCalledExactlyOnceWith('focus-left');
	await expect.element(trigger).not.toHaveFocus();
});

test('inline position styles are the only styles applied', async () => {
	await renderFixture();
	await trigger.click();
	await expect.element(content).toBeVisible();
	const { style } = content.element() as HTMLElement;
	const positional = ['position', 'left', 'right', 'top', 'bottom', 'margin', 'inset', '--rime-'];
	expect([...style].every((name) => positional.some((allowed) => name.startsWith(allowed)))).toBe(true);
});

test('the popup flips to stay in the viewport', async () => {
	await renderFixture();
	await page.viewport(800, 300);
	const element = trigger.element() as HTMLElement;
	element.style.position = 'fixed';
	element.style.bottom = '0';
	await trigger.click();
	await expect.element(content).toBeVisible();
	await expect.poll(() => content.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(300);
});

test('role sets the popup role and the trigger aria-haspopup', async () => {
	await renderFixture({ role: 'menu' });
	await expect.element(trigger).toHaveAttribute('aria-haspopup', 'menu');
	await trigger.click();
	await expect.element(content).toHaveAttribute('role', 'menu');
});

test('without options it stays a dialog', async () => {
	await renderFixture();
	await expect.element(trigger).toHaveAttribute('aria-haspopup', 'dialog');
	await trigger.click();
	await expect.element(content).toHaveAttribute('role', 'dialog');
});

test('placement positions the popup', async () => {
	await renderFixture({ placement: () => 'top-start' });
	const element = trigger.element() as HTMLElement;
	element.style.cssText = 'position: fixed; top: 300px';
	await trigger.click();
	await expect.element(content).toBeVisible();
	await expect
		.poll(() => {
			const { top, bottom } = content.element().getBoundingClientRect();
			const triggerTop = element.getBoundingClientRect().top;
			return top > 0 && Math.round(bottom) === Math.round(triggerTop);
		})
		.toBe(true);
});

function placeTrigger(css: string) {
	(trigger.element() as HTMLElement).style.cssText = `position: fixed; margin: 0; ${css}`;
}

const rectOf = (locator: typeof trigger) => locator.element().getBoundingClientRect();
const measured = (name: string) =>
	parseFloat((content.element() as HTMLElement).style.getPropertyValue(`--rime-${name}`));

test('without an offset the popup touches the trigger', async () => {
	await renderFixture();
	await trigger.click();
	await expect.poll(() => rectOf(content).top - rectOf(trigger).bottom).toBeCloseTo(0, 0);
});

test.each([
	['below the trigger', 'top: 100px', () => rectOf(content).top - rectOf(trigger).bottom],
	['above it once flipped', 'bottom: 0', () => rectOf(trigger).top - rectOf(content).bottom]
])('offset leaves its gap %s', async (_, css, gap) => {
	await renderFixture({ offset: () => 6 });
	placeTrigger(css);
	await trigger.click();
	await expect.poll(gap).toBeCloseTo(6, 0);
});

test('--rime-trigger-width follows the trigger while the popup is open', async () => {
	await renderFixture();
	placeTrigger('top: 100px; box-sizing: border-box; width: 240px');
	await trigger.click();
	await expect.poll(() => measured('trigger-width')).toBe(240);
	(trigger.element() as HTMLElement).style.width = '310px';
	await expect.poll(() => measured('trigger-width')).toBe(310);
});

test('--rime-available-height is the room left beyond the offset, on the side the popup is on', async () => {
	await renderFixture({ offset: () => 6 });
	placeTrigger('top: 100px; height: 30px; box-sizing: border-box');
	await trigger.click();
	await expect.poll(() => measured('available-height')).toBeCloseTo(768 - 130 - 6, 0);
	await page.viewport(1024, 400);
	await expect.poll(() => measured('available-height')).toBeCloseTo(400 - 130 - 6, 0);
});

test('a popup capped at the available height opens on the roomier side, inside the viewport', async () => {
	const style = document.createElement('style');
	style.textContent = `
		[data-testid='content'] { box-sizing: border-box; max-height: var(--rime-available-height); overflow-y: auto }
		[data-testid='inside'] { height: 2000px }
	`;
	document.head.append(style);
	await renderFixture({ offset: () => 6 });
	placeTrigger('top: 500px; height: 30px; box-sizing: border-box');
	await trigger.click();
	await expect.poll(() => rectOf(content).top).toBeCloseTo(0, 0);
	await expect.poll(() => rectOf(content).bottom).toBeCloseTo(494, 0);
	style.remove();
});

test('anchorProps carries state but no button behaviour', async () => {
	let anchored!: Popover;
	await render(PopoverAnchorFixture, { expose: (instance: Popover) => (anchored = instance) });
	const anchor = page.getByTestId('anchor');
	await expect.element(anchor).toHaveAttribute('aria-expanded', 'false');
	await expect.element(anchor).not.toHaveAttribute('aria-haspopup');
	await expect.element(anchor).not.toHaveAttribute('type');
	anchored.show();
	await expect.element(content).toBeVisible();
	await expect.element(anchor).toHaveAttribute('aria-expanded', 'true');
	await expect.element(anchor).toHaveAttribute('data-open');
	await anchor.click();
	await expect.element(content).toBeVisible();
});

test('a pointerdown on a registered part does not close', async () => {
	let anchored!: Popover;
	await render(PopoverAnchorFixture, { expose: (instance: Popover) => (anchored = instance) });
	anchored.show();
	await expect.element(content).toBeVisible();
	await page.getByTestId('part').click();
	await expect.element(content).toBeVisible();
	await outside.click();
	await expect.element(content).not.toBeInTheDocument();
});
