import { render } from 'svelte/server';
import { expect, test } from 'vitest';
import BlockDescriptionFixture from './fixtures/BlockDescriptionFixture.svelte';
import Switch from './Switch.svelte';

test('the server renders the switch, its label and description wiring, and the hidden input', () => {
	const { body } = render(Switch, {
		props: { id: 'wifi', checked: true, name: 'wifi', label: 'Wi-Fi', description: 'Join known networks' }
	});
	expect(body).toContain('role="switch"');
	expect(body).toContain('aria-checked="true"');
	expect(body).toContain('aria-labelledby="wifi-label"');
	expect(body).toContain('aria-describedby="wifi-description"');
	expect(body).toContain('for="wifi"');
	expect(body).toMatch(/<input type="hidden" name="wifi" value="on"(?![^>]*disabled)/);
});

test('the server renders no label, description or input when none are asked for', () => {
	const { body } = render(Switch, { props: { 'aria-label': 'Mute' } });
	expect(body).toContain('aria-label="Mute"');
	expect(body).not.toContain('<label');
	expect(body).not.toContain('aria-describedby');
	expect(body).not.toContain('type="hidden"');
});

test('an unchecked switch renders its hidden input disabled, so it submits nothing', () => {
	const { body } = render(Switch, { props: { name: 'wifi' } });
	expect(body).toContain('aria-checked="false"');
	expect(body).toMatch(/<input type="hidden" name="wifi" value="on"[^>]*disabled/);
});

test('a description snippet with block content stays inside the described element', () => {
	const { body } = render(BlockDescriptionFixture);
	expect(body).toMatch(/<div id="wifi-description"[^>]*>(?:(?!<\/div>).)*<ul>/s);
});
