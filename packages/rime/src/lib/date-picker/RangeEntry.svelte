<script lang="ts">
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

	let { value, locale, labels, classes, commit, reveal, isAllowed }: Props = $props();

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

	function validate(endpoint: Endpoint): DateRange | { endpoint: Endpoint; message: string } {
		const start = parseNumericDate(text.start, locale);
		if (start === null) return { endpoint: 'start', message: labels.invalidDate };
		const end = parseNumericDate(text.end, locale);
		if (end === null) return { endpoint: 'end', message: labels.invalidDate };
		if (compareDates(end, start) < 0) return { endpoint: 'end', message: labels.endBeforeStart };
		if (!isAllowed({ start, end })) return { endpoint, message: labels.unavailable };
		return { start, end };
	}

	function onkeydown(endpoint: Endpoint, event: KeyboardEvent): void {
		if (event.key !== 'Enter') return;
		// Enter would otherwise submit the surrounding form with the old value.
		event.preventDefault();
		const result = validate(endpoint);
		if ('message' in result) {
			error = result;
		} else {
			commit(result);
		}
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
				aria-describedby={invalid ? errorId : undefined}
				data-invalid={invalid ? '' : undefined}
				class={classes.entryInput}
				oninput={(event) => oninput(endpoint, event.currentTarget.value)}
				onkeydown={(event) => onkeydown(endpoint, event)}
			/>
		</label>
	{/each}
	<p id={errorId} aria-live="polite" class={classes.entryError} hidden={error === null}>
		{error?.message ?? ''}
	</p>
</div>
