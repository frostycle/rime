import { hydrate, tick, unmount } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import { switchProps, switchServerHtml } from 'virtual:server-html';
import Switch from './Switch.svelte';

afterEach(() => {
	vi.restoreAllMocks();
	document.body.replaceChildren();
});

test('hydrating server markup keeps ids, label wiring and the checked state', async () => {
	const warn = vi.spyOn(console, 'warn');
	const error = vi.spyOn(console, 'error');
	const container = document.body.appendChild(document.createElement('div'));
	container.innerHTML = switchServerHtml;

	const app = hydrate(Switch, { target: container, props: switchProps });
	await tick();
	const button = container.querySelector<HTMLButtonElement>('button[role="switch"]')!;

	expect(warn).not.toHaveBeenCalled();
	expect(error).not.toHaveBeenCalled();
	expect(document.getElementById(button.getAttribute('aria-labelledby')!)?.textContent?.trim()).toBe('Wi-Fi');
	expect(button.getAttribute('aria-checked')).toBe('true');
	button.click();
	await tick();
	expect(button.getAttribute('aria-checked')).toBe('false');
	await unmount(app);
});
