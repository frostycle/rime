declare module 'virtual:server-html' {
	export const serverHtml: Record<string, string>;
	export const value: { start: string; end: string };
	export const locales: string[];
	export const switchServerHtml: string;
	export const switchProps: import('../src/lib/switch/types.js').SwitchProps;
	export const switchWithoutIdServerHtml: string;
	export const switchWithoutIdProps: import('../src/lib/switch/types.js').SwitchProps;
	export const nativeSelectServerHtml: string;
}
