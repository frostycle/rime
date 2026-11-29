<script lang="ts">
	import { tick } from 'svelte';
	import { isComposing } from '../internal/interaction.js';
	import { compareDates, formatNumericDate, numericDatePattern, parseNumericDate } from './dates.js';
	import type { EntryArgs } from './PickerBase.svelte';
	import type { DateRange } from './selection.js';
	import type { PickerClasses, RangeEntryLabels } from './types.js';

	type Endpoint = 'start' | 'end';

	type Props = EntryArgs<DateRange> & {
		value: DateRange | null;
		locale: string;
		labels: RangeEntryLabels;
		classes: PickerClasses;
	};

	let { value, locale, labels, classes, commit, reveal, isDateAllowed, isAllowed }: Props = $props();

	const id = $props.id();
	const errorId = `${id}-error`;
	const pattern = $derived(numericDatePattern(locale));

	let text = $state<Record<Endpoint, string>>({ start: '', end: '' });
	let error = $state<{ endpoint: Endpoint; message: string } | null>(null);

	$effect.pre(() => {
		text = {
			start: value ? formatNumericDate(value.start, locale) : '',
			end: value ? formatNumericDate(value.end, locale) : ''
		};
		error = null;
	});

	function oninput(endpoint: Endpoint, next: string): void {
		text[endpoint] = next;
		error = null;
		const date = parseNumericDate(next, locale);
		if (date !== null) reveal(date);
	}

	function validate(): DateRange | { endpoint: Endpoint; message: string } {
		const start = parseNumericDate(text.start, locale);
		if (start === null) return { endpoint: 'start', message: labels.invalidDate };
		const end = parseNumericDate(text.end, locale);
		if (end === null) return { endpoint: 'end', message: labels.invalidDate };
		if (compareDates(end, start) < 0) return { endpoint: 'end', message: labels.endBeforeStart };
		if (!isDateAllowed(start)) return { endpoint: 'start', message: labels.unavailable };
		// The start is allowed, so a disabled end or a broken length limit is blamed on End.
		if (!isDateAllowed(end) || !isAllowed({ start, end })) {
			return { endpoint: 'end', message: labels.unavailable };
		}
		return { start, end };
	}

	async function onkeydown(event: KeyboardEvent): Promise<void> {
		// This Enter confirms an IME conversion, not the date.
		if (event.key !== 'Enter' || isComposing(event)) return;
		// Enter would otherwise submit the surrounding form with the old value.
		event.preventDefault();
		const result = validate();
		if (!('message' in result)) {
			commit(result);
			return;
		}
		// A live region only speaks when its text changes, so a repeat of the same error
		// is cleared first to be announced again.
		error = null;
		await tick();
		error = result;
	}
</script>

<div class={classes.entry}>
	{#each ['start', 'end'] as const as endpoint (endpoint)}
		{@const invalid = error?.endpoint === endpoint}
		<label class={classes.entryField}>
			<span class={classes.entryLabel}>{labels[endpoint]}</span>
			<input
				type="text"
				inputmode="numeric"
				autocomplete="off"
				placeholder={pattern}
				value={text[endpoint]}
				aria-invalid={invalid || undefined}
				aria-describedby={errorId}
				data-invalid={invalid ? '' : undefined}
				class={classes.entryInput}
				oninput={(event) => oninput(endpoint, event.currentTarget.value)}
				{onkeydown}
			/>
		</label>
	{/each}
	<!-- Never hidden: screen readers skip live-region changes made while it is hidden. Both fields
	     point at it, so the error is read out whichever field holds focus. -->
	<p id={errorId} aria-live="polite" class={classes.entryError}>{error?.message ?? ''}</p>
</div>
