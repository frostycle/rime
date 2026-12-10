import type { SwitchClasses } from '@frostycle/rime/switch';

export const switchClasses: SwitchClasses = {
	root: 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 py-4',
	switch:
		'relative col-start-2 row-span-2 row-start-1 inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full bg-gray-500 p-0.5 transition-colors duration-150 data-checked:bg-blue-600 data-hover:bg-gray-600 data-checked:data-hover:bg-blue-700 data-focus:outline-2 data-focus:outline-offset-2 data-focus:outline-blue-600 data-disabled:cursor-not-allowed data-disabled:opacity-50 motion-reduce:transition-none dark:bg-gray-500 dark:data-checked:bg-blue-500',
	thumb:
		'size-5 rounded-full bg-white shadow-sm transition-transform duration-0 in-data-changing:duration-150 data-checked:translate-x-5 motion-reduce:transition-none',
	label: 'col-start-1 row-start-1 cursor-pointer text-sm font-medium text-fg data-disabled:cursor-not-allowed',
	description: 'col-start-1 row-start-2 m-0 text-sm text-fg-muted'
};
