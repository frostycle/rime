import { hydrate, tick, unmount } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import { nativeSelectServerHtml } from 'virtual:server-html';
import FormNativeSelectFixture from './fixtures/FormNativeSelectFixture.svelte';

afterEach(() => {
	vi.restoreAllMocks();
	document.body.replaceChildren();
});

function serverRendered() {
	const container = document.body.appendChild(document.createElement('div'));
	container.innerHTML = nativeSelectServerHtml;
	return {
		container,
		select: () => container.querySelector('select')!,
		hiddenInput: () => container.querySelector<HTMLInputElement>('input[type="hidden"]')!,
		output: () => container.querySelector('output')!.textContent
	};
}

test('an option picked before hydration is kept, bound and reported once through onchange', async () => {
	const warn = vi.spyOn(console, 'warn');
	const error = vi.spyOn(console, 'error');
	const page = serverRendered();
	page.select().value = 'jp';
	const onchange = vi.fn();

	const app = hydrate(FormNativeSelectFixture, { target: page.container, props: { onchange } });
	await tick();

	expect(warn).not.toHaveBeenCalled();
	expect(error).not.toHaveBeenCalled();
	expect(page.select().value).toBe('jp');
	expect(page.output()).toBe('jp');
	expect(page.hiddenInput().value).toBe('jp');
	expect(onchange).toHaveBeenCalledTimes(1);
	expect(onchange).toHaveBeenCalledWith('jp');
	await unmount(app);
});

test('a form reset after a pick kept from before hydration restores the server-rendered value', async () => {
	const page = serverRendered();
	page.select().value = 'jp';
	const app = hydrate(FormNativeSelectFixture, { target: page.container, props: {} });
	await tick();

	page.container.querySelector('form')!.reset();
	await tick();

	expect(page.select().value).toBe('');
	expect(page.output()).toBe('');
	await unmount(app);
});

test('hydrating without a pick keeps the server value and calls no onchange', async () => {
	const page = serverRendered();
	const onchange = vi.fn();
	const app = hydrate(FormNativeSelectFixture, { target: page.container, props: { onchange } });
	await tick();

	expect(page.select().value).toBe('');
	expect(page.output()).toBe('');
	expect(onchange).not.toHaveBeenCalled();
	await unmount(app);
});
