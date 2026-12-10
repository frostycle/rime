import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('the live menu runs an action', async ({ page }) => {
	await page.goto('/dropdown-menu');
	const demo = page.locator('section[aria-labelledby="demo"]');
	await demo.getByRole('button', { name: 'Actions' }).click();
	await page.getByRole('menuitem', { name: 'Duplicate' }).click();
	await expect(demo.getByRole('status')).toHaveText('Selected: Duplicate');
});

test('the live select is labelled and binds its value', async ({ page }) => {
	await page.goto('/select');
	const demo = page.locator('section[aria-labelledby="demo"]');
	await demo.getByRole('combobox', { name: 'Country' }).click();
	await expect(page.getByRole('listbox', { name: 'Country' })).toBeVisible();
	await page.getByRole('option', { name: 'Thailand' }).click();
	await expect(demo.getByRole('status')).toHaveText("value = 'th'");
});

test('the live native select is labelled and binds its value', async ({ page }) => {
	await page.goto('/native-select');
	const demo = page.locator('section[aria-labelledby="demo"]');
	await demo.getByRole('combobox', { name: 'Country' }).selectOption('th');
	await expect(demo.getByRole('status')).toHaveText("value = 'th'");
});

test('a native select pick made before the page hydrates is kept', async ({ page }) => {
	await page.route('**/_app/immutable/**/*.js', async (route) => {
		await new Promise((resolve) => setTimeout(resolve, 1000));
		await route.continue();
	});
	await page.goto('/native-select', { waitUntil: 'commit' });
	const demo = page.locator('section[aria-labelledby="demo"]');
	await demo.getByRole('combobox', { name: 'Country' }).selectOption('th');
	await expect(demo.getByRole('status')).toHaveText("value = 'th'");
	await expect(demo.getByRole('combobox', { name: 'Country' })).toHaveValue('th');
});

test('the live combobox filters as you type and binds its value', async ({ page }) => {
	await page.goto('/combobox');
	const demo = page.locator('section[aria-labelledby="demo"]');
	const input = demo.getByRole('combobox', { name: 'Timezone' });
	await input.click();
	await input.fill('jakar');
	await page.getByRole('option', { name: 'Asia/Jakarta' }).click();
	await expect(demo.getByRole('status')).toHaveText("value = 'Asia/Jakarta'");
});

test('a deep link lands on its section', async ({ page }) => {
	await page.goto('/select#keyboard');
	await expect(page).toHaveURL(/#keyboard$/);
	await expect(page.locator('#keyboard')).toBeInViewport();
});

for (const [route, files] of [
	['/dropdown-menu', ['menu-classes.ts', 'AppMenu.svelte']],
	['/select', ['select-classes.ts', 'AppSelect.svelte']],
	['/combobox', ['combobox-classes.ts', 'AppCombobox.svelte']]
] as const) {
	for (const file of files) {
		test(`${route} recipe shows ${file} exactly as the demo runs it`, async ({ page }) => {
			const source = readFileSync(new URL(`../src/lib/demos/${file}`, import.meta.url), 'utf8');
			await page.goto(route);
			const shown = page.locator('section[aria-labelledby="recipe"]').getByRole('group', { name: file });
			expect((await shown.textContent())?.trimEnd()).toBe(source.trimEnd());
		});
	}
}

const sectionIds = {
	'/dropdown-menu': ['demo', 'usage', 'props', 'snippets', 'keyboard', 'attributes', 'recipe', 'behaviour'],
	'/select': ['demo', 'usage', 'labelling', 'props', 'snippets', 'keyboard', 'attributes', 'forms', 'recipe', 'behaviour'],
	'/native-select': ['demo', 'usage', 'touch', 'props', 'attributes', 'forms', 'behaviour'],
	'/combobox': ['demo', 'usage', 'filtering', 'labelling', 'props', 'snippets', 'keyboard', 'attributes', 'forms', 'recipe', 'behaviour']
};

for (const [route, ids] of Object.entries(sectionIds)) {
	test(`${route} has its sections in order`, async ({ page }) => {
		await page.goto(route);
		const found = await page.locator('main h2').evaluateAll((nodes) => nodes.map((node) => node.id));
		expect(found).toEqual(ids);
	});
}

test('the live switch toggles from its label and reports the save', async ({ page }) => {
	await page.goto('/switch');
	const demo = page.locator('section[aria-labelledby="demo"]');
	await demo.getByText('Bluetooth', { exact: true }).click();
	await expect(demo.getByRole('switch', { name: 'Bluetooth' })).toHaveAttribute('aria-checked', 'true');
	await expect(demo.getByRole('status')).toHaveText('Saved: Bluetooth on');
});

test('the demo thumb animates only a user toggle', async ({ page }) => {
	await page.goto('/switch');
	const bluetooth = page.locator('section[aria-labelledby="demo"]').getByRole('switch', { name: 'Bluetooth' });
	const thumb = bluetooth.locator('span');
	await expect(thumb).toHaveCSS('transition-duration', '0s');
	const durationDuringToggle = await bluetooth.evaluate(async (button: HTMLButtonElement) => {
		button.click();
		await new Promise<void>((resolve) => queueMicrotask(resolve));
		return getComputedStyle(button.querySelector('span')!).transitionDuration;
	});
	expect(durationDuringToggle).toBe('0.15s');
	await expect(thumb).toHaveCSS('transition-duration', '0s');
});
