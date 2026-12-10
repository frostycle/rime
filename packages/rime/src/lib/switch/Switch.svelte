<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { announceChange } from '../internal/form-change.js';
	import { watchFormReset } from '../internal/form-reset.js';
	import { interactionProps, isComposing } from '../internal/interaction.js';
	import type { SwitchProps } from './types.js';

	let {
		checked = $bindable(false),
		onchange,
		id: idProp,
		name,
		value = 'on',
		form,
		disabled = false,
		autofocus = false,
		label,
		description,
		'aria-label': ariaLabel,
		classes = {},
		thumb
	}: SwitchProps = $props();

	const generatedId = $props.id();
	const id = $derived(idProp ?? generatedId);
	const labelId = $derived(`${id}-label`);
	const descriptionId = $derived(`${id}-description`);

	let buttonElement = $state<HTMLButtonElement>();
	let hiddenInput = $state<HTMLInputElement>();

	const checkedAtMount = untrack(() => checked);

	$effect(() => {
		if (!buttonElement) return;
		return watchFormReset(buttonElement, () => (checked = checkedAtMount));
	});

	let changing = $state(false);
	let changingFrame = 0;

	function markChanging(): void {
		cancelAnimationFrame(changingFrame);
		changing = true;
		changingFrame = requestAnimationFrame(() => {
			changingFrame = requestAnimationFrame(() => (changing = false));
		});
	}

	$effect(() => () => cancelAnimationFrame(changingFrame));

	function toggle(): void {
		markChanging();
		checked = !checked;
		announceChange(hiddenInput);
		onchange?.(checked);
	}

	// Implicit submission, as Enter in a checkbox does: through the form's first submit button so its
	// name, value and formaction apply (SvelteKit named actions), and not at all while that button is disabled.
	function submitOwningForm(): void {
		const form = buttonElement?.form;
		if (!form) return;
		const defaultButton = [...form.elements].find(
			(element): element is HTMLButtonElement | HTMLInputElement =>
				(element instanceof HTMLButtonElement || element instanceof HTMLInputElement) &&
				(element.type === 'submit' || element.type === 'image')
		);
		if (defaultButton?.disabled) return;
		form.requestSubmit(defaultButton);
	}

	// A native button clicks on Enter; a switch submits its form instead.
	function handleKeydown(event: KeyboardEvent): void {
		if (event.key !== 'Enter' || isComposing(event)) return;
		event.preventDefault();
		submitOwningForm();
	}

	// A click on interactive content inside the label doesn't activate the label, so the switch shouldn't take focus.
	function focusFromLabel(event: MouseEvent & { currentTarget: HTMLLabelElement }): void {
		const interactive = (event.target as Element).closest('a, button, input, select, textarea');
		if (interactive && event.currentTarget.contains(interactive)) return;
		buttonElement?.focus({ focusVisible: false });
	}
</script>

{#snippet text(content: string | Snippet)}
	{#if typeof content === 'string'}{content}{:else}{@render content()}{/if}
{/snippet}

<div
	class={classes.root}
	data-checked={checked ? '' : undefined}
	data-disabled={disabled ? '' : undefined}
	data-changing={changing ? '' : undefined}
>
	<!-- svelte-ignore a11y_autofocus -->
	<button
		bind:this={buttonElement}
		type="button"
		role="switch"
		{id}
		aria-checked={String(checked) as 'true' | 'false'}
		aria-label={ariaLabel}
		aria-labelledby={label ? labelId : undefined}
		aria-describedby={description ? descriptionId : undefined}
		class={classes.switch}
		{disabled}
		{form}
		{autofocus}
		data-checked={checked ? '' : undefined}
		data-disabled={disabled ? '' : undefined}
		data-changing={changing ? '' : undefined}
		data-autofocus={autofocus ? '' : undefined}
		onclick={toggle}
		onkeydown={handleKeydown}
		{...interactionProps}
	>
		{#if thumb}
			{@render thumb({ checked })}
		{:else}
			<span class={classes.thumb} data-checked={checked ? '' : undefined}></span>
		{/if}
	</button>
	{#if label}
		<!-- Label activation clicks the button but leaves focus behind; the handler only moves focus, the
		     browser does the one toggle. Keyboard users never reach the label, so no key handler. -->
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
		<label
			id={labelId}
			for={id}
			class={classes.label}
			data-checked={checked ? '' : undefined}
			data-disabled={disabled ? '' : undefined}
			onclick={focusFromLabel}
		>
			{@render text(label)}
		</label>
	{/if}
	{#if description}
		<!-- A div, not a p: a snippet may hold block content, which a p can't contain and the parser would split. -->
		<div
			id={descriptionId}
			class={classes.description}
			data-checked={checked ? '' : undefined}
			data-disabled={disabled ? '' : undefined}
		>
			{@render text(description)}
		</div>
	{/if}
	{#if name && !disabled}
		<input bind:this={hiddenInput} type="hidden" {name} {value} {form} disabled={!checked} />
	{/if}
</div>
