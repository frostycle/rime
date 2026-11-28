<script lang="ts">
	import type { Snippet } from 'svelte';
	import { interactionProps } from '../internal/interaction.js';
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
</script>

{#snippet text(content: string | Snippet)}
	{#if typeof content === 'string'}{content}{:else}{@render content()}{/if}
{/snippet}

<div class={classes.root} data-checked={checked ? '' : undefined} data-disabled={disabled ? '' : undefined}>
	<!-- svelte-ignore a11y_autofocus -->
	<button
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
		{...interactionProps}
	>
		{#if thumb}
			{@render thumb({ checked })}
		{:else}
			<span class={classes.thumb} data-checked={checked ? '' : undefined}></span>
		{/if}
	</button>
	{#if label}
		<label id={labelId} for={id} class={classes.label} data-checked={checked ? '' : undefined} data-disabled={disabled ? '' : undefined}>
			{@render text(label)}
		</label>
	{/if}
	{#if description}
		<p
			id={descriptionId}
			class={classes.description}
			data-checked={checked ? '' : undefined}
			data-disabled={disabled ? '' : undefined}
		>
			{@render text(description)}
		</p>
	{/if}
	{#if name && !disabled}
		<input type="hidden" {name} {value} {form} disabled={!checked} />
	{/if}
</div>
