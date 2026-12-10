import type { Plugin, ViteDevServer } from 'vite';

const MODULE_ID = 'virtual:server-html';
const RESOLVED_ID = `\0${MODULE_ID}`;

export const HYDRATION_VALUE = { start: '2026-10-01', end: '2026-10-31' };
export const HYDRATION_LOCALES = ['en-US', 'id-ID', 'en-GB'];
export const SWITCH_PROPS = { id: 'wifi', checked: true, name: 'wifi', label: 'Wi-Fi', description: 'Join known networks' };
export const SWITCH_PROPS_WITHOUT_ID = { label: 'Wi-Fi', description: 'Join known networks' };

/** Renders the range picker and the switch with the server compiler so browser tests can hydrate real server HTML. */
export function serverHtmlPlugin(): Plugin {
	let server: ViteDevServer;
	return {
		name: 'rime:server-html',
		configureServer(devServer) {
			server = devServer;
		},
		resolveId(id) {
			return id === MODULE_ID ? RESOLVED_ID : undefined;
		},
		async load(id) {
			if (id !== RESOLVED_ID) return undefined;
			const { render } = await server.ssrLoadModule('svelte/server');
			const { default: DateRangePicker } = await server.ssrLoadModule(
				'/src/lib/date-picker/DateRangePicker.svelte'
			);
			const serverHtml = Object.fromEntries(
				HYDRATION_LOCALES.map((locale) => [
					locale,
					render(DateRangePicker, { props: { value: HYDRATION_VALUE, locale } }).body
				])
			);
			const { default: Switch } = await server.ssrLoadModule('/src/lib/switch/Switch.svelte');
			const switchServerHtml = render(Switch, { props: SWITCH_PROPS }).body;
			const switchWithoutIdServerHtml = render(Switch, { props: SWITCH_PROPS_WITHOUT_ID }).body;
			const { default: FormNativeSelectFixture } = await server.ssrLoadModule(
				'/src/lib/select/fixtures/FormNativeSelectFixture.svelte'
			);
			const nativeSelectServerHtml = render(FormNativeSelectFixture).body;
			return `export const serverHtml = ${JSON.stringify(serverHtml)};
export const value = ${JSON.stringify(HYDRATION_VALUE)};
export const locales = ${JSON.stringify(HYDRATION_LOCALES)};
export const switchServerHtml = ${JSON.stringify(switchServerHtml)};
export const switchProps = ${JSON.stringify(SWITCH_PROPS)};
export const switchWithoutIdServerHtml = ${JSON.stringify(switchWithoutIdServerHtml)};
export const switchWithoutIdProps = ${JSON.stringify(SWITCH_PROPS_WITHOUT_ID)};
export const nativeSelectServerHtml = ${JSON.stringify(nativeSelectServerHtml)};`;
		}
	};
}
