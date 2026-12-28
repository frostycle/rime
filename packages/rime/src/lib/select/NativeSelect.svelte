<script lang="ts" generics="T extends SelectOption">
	import { untrack } from 'svelte';
	import { ConstraintValidation } from '../internal/constraint-validation.svelte.js';
	import { announceChange } from '../internal/form-change.js';
	import { watchFormReset } from '../internal/form-reset.js';
	import { interactionProps } from '../internal/interaction.js';
	import { flattenItems, isGroup, isSeparator, withoutEmptyGroups } from '../internal/list-items.js';
	import type { NativeSelectProps, SelectOption } from './types.js';

	let {
		items,
		value = $bindable(null),
		onchange,
		id: idProp,
		name,
		placeholder,
		disabled = false,
		required = false,
		'aria-describedby': ariaDescribedby,
		'aria-invalid': ariaInvalid,
		'aria-label': ariaLabel,
		'aria-labelledby': ariaLabelledby,
		classes = {}
	}: NativeSelectProps<T> = $props();

	const generatedId = $props.id();
	const id = $derived(idProp ?? generatedId);
	const shownItems = $derived(withoutEmptyGroups(items));
	const missingValue = $derived(
		value !== null && value !== '' && !flattenItems(items).some((option) => option.value === value)
			? value
			: null
	);

	let hiddenInput = $state<HTMLInputElement>();
	let selectElement = $state<HTMLSelectElement>();

	const validation = new ConstraintValidation({
		trigger: () => selectElement ?? null,
		required: () => required,
		disabled: () => disabled,
		empty: () => value === null || value === ''
	});

	// `false` counts as unset: `aria-invalid={hasServerError}` must not hide a failed required check.
	const markedInvalid = $derived(
		ariaInvalid && ariaInvalid !== 'false' ? { 'aria-invalid': ariaInvalid, 'data-invalid': '' } : {}
	);

	const valueAtMount = untrack(() => value);

	// Svelte sets a select's value as it hydrates, which drops an option the user picked before then; it
	// keeps such a value only for inputs. The server-rendered select is in the DOM while this script runs,
	// and the server marks the rendered value as `selected`, so a selected option that isn't the default
	// one is the user's pick.
	function readPickBeforeHydration(elementId: string): string | null {
		if (typeof document === 'undefined') return null;
		const element = document.getElementById(elementId);
		if (!(element instanceof HTMLSelectElement)) return null;
		const picked = element.selectedOptions[0];
		const rendered = [...element.options].some((option) => option.defaultSelected);
		return picked && rendered && !picked.defaultSelected ? picked.value : null;
	}

	const pickBeforeHydration = untrack(() => readPickBeforeHydration(id));

	// The browser already fired the select's change event before hydration, so only onchange is told.
	$effect(() => {
		if (pickBeforeHydration === null) return;
		untrack(() => {
			value = pickBeforeHydration;
			onchange?.(pickBeforeHydration);
		});
	});

	// The browser resets a select after the reset event, to the option marked as selected in its
	// markup (defaultSelected), so setting the element from a reset handler would be overwritten.
	// Marking a fresh option also selects it, so the current selection is put back afterwards.
	$effect(() => {
		// Re-run whenever the option elements are re-rendered.
		void shownItems;
		void missingValue;
		if (!selectElement) return;
		const restored = valueAtMount ?? '';
		const current = selectElement.selectedIndex;
		const options = [...selectElement.options];
		const target = options.find((option) => option.value === restored);
		for (const option of options) option.defaultSelected = option === target;
		selectElement.selectedIndex = current;
	});

	$effect(() => {
		if (!selectElement) return;
		return watchFormReset(selectElement, () => {
			validation.reset();
			value = valueAtMount;
		});
	});

	function pick(next: string): void {
		if (next === value) return;
		value = next;
		announceChange(hiddenInput);
		onchange?.(next);
	}
</script>

{#snippet optionElement(option: T)}
	<option value={option.value} disabled={option.disabled}>{option.label}</option>
{/snippet}

<select
	bind:this={selectElement}
	{id}
	{disabled}
	{required}
	value={value ?? ''}
	class={classes.select}
	data-disabled={disabled ? '' : undefined}
	aria-describedby={ariaDescribedby}
	aria-label={ariaLabel}
	aria-labelledby={ariaLabelledby}
	{...validation.triggerProps}
	{...markedInvalid}
	oninvalid={validation.recordFailure}
	onchange={(event) => pick(event.currentTarget.value)}
	{...interactionProps}
>
	<!-- Without a selected option, a native select shows and submits its first real one. -->
	<option value="" disabled hidden>{placeholder ?? ''}</option>
	{#if missingValue !== null}
		<option value={missingValue} disabled hidden></option>
	{/if}
	{#each shownItems as entry, index (index)}
		{#if isSeparator(entry)}
			<hr />
		{:else if isGroup(entry)}
			<optgroup label={entry.label}>
				{#each entry.items as option (option.value)}{@render optionElement(option)}{/each}
			</optgroup>
		{:else}
			{@render optionElement(entry)}
		{/if}
	{/each}
</select>

{#if name && !disabled}
	<input bind:this={hiddenInput} type="hidden" {name} value={value ?? ''} />
{/if}
