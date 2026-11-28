import type { Snippet } from 'svelte';

export type SwitchClasses = {
	root?: string;
	switch?: string;
	thumb?: string;
	label?: string;
	description?: string;
};

export type SwitchThumbSnippetArgs = { checked: boolean };

export type SwitchProps = {
	checked?: boolean;
	onchange?: (checked: boolean) => void;
	id?: string;
	name?: string;
	value?: string;
	form?: string;
	disabled?: boolean;
	autofocus?: boolean;
	label?: string | Snippet;
	description?: string | Snippet;
	'aria-label'?: string;
	classes?: SwitchClasses;
	thumb?: Snippet<[SwitchThumbSnippetArgs]>;
};
