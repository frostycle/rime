import type { SwitchProps } from '@frostycle/rime/switch';
import type { ComponentReference } from './types.js';

export const switchReference: ComponentReference<SwitchProps> = {
	props: {
		checked: { type: 'boolean', default: 'false', notes: 'Bindable.' },
		onchange: {
			type: '(checked: boolean) => void',
			notes: 'Called when the user toggles the switch. Not called when the parent sets checked.'
		},
		id: {
			type: 'string',
			default: 'a generated id',
			notes: "The button's id. The label and description ids are derived from it."
		},
		name: {
			type: 'string',
			notes:
				'Renders a hidden input that submits value while the switch is on and nothing while it is off, like a checkbox. A toggle fires bubbling input and change events from it.'
		},
		value: { type: 'string', default: "'on'", notes: 'What the form submits while the switch is on.' },
		form: {
			type: 'string',
			notes: 'The id of a form elsewhere on the page. The switch submits with it, resets with it and Enter submits it.'
		},
		disabled: {
			type: 'boolean',
			default: 'false',
			notes: 'Disables the button and the label, and renders no hidden input.'
		},
		autofocus: { type: 'boolean', default: 'false', notes: 'Focuses the switch on mount.' },
		label: {
			type: 'string | Snippet',
			notes: 'Renders a <label for> after the switch that names it. Clicking it toggles the switch and focuses it.'
		},
		description: {
			type: 'string | Snippet',
			notes: 'Renders a block after the label, read as the switch’s description. It may hold block content such as a list.'
		},
		'aria-label': { type: 'string', notes: 'Names an icon-only switch that has no visible label.' },
		classes: {
			type: '{ root, switch, thumb, label, description }',
			notes: 'Classes for default-rendered elements. switch is the button, which draws the track.'
		},
		thumb: { args: 'checked', notes: 'Replaces the button’s content, the default thumb.' }
	},
	keyboard: [
		{ keys: 'Space', action: 'Toggle the switch' },
		{ keys: 'Enter', action: 'Submit the form the switch belongs to. It does not toggle' }
	],
	attributes: [
		{ element: 'Root', attributes: 'data-checked, data-disabled, data-changing' },
		{
			element: 'Switch',
			attributes: 'data-checked, data-disabled, data-changing, data-autofocus, data-hover, data-focus, data-active'
		},
		{ element: 'Thumb (default)', attributes: 'data-checked' },
		{ element: 'Label, description', attributes: 'data-checked, data-disabled' }
	]
};
