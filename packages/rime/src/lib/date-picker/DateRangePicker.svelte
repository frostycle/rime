<script lang="ts">
	import PickerBase, { type EntryArgs, type FormField } from './PickerBase.svelte';
	import RangeEntry from './RangeEntry.svelte';
	import { formatDateRange } from './dates.js';
	import { rangeSelection, type DateRange } from './selection.js';
	import type { DateRangePickerProps, RangeEntryLabels } from './types.js';

	const DEFAULT_ENTRY_LABELS: RangeEntryLabels = {
		start: 'Start date',
		end: 'End date',
		invalidDate: 'Enter a real date',
		endBeforeStart: 'End date is before start date',
		unavailable: 'Those dates are not available'
	};

	let {
		value = $bindable(null),
		locale = 'en-US',
		labels,
		typedEntry = false,
		classes = {},
		startName,
		endName,
		...rest
	}: DateRangePickerProps = $props();

	const entryLabels = $derived({ ...DEFAULT_ENTRY_LABELS, ...labels });

	const formatLabel = ({ start, end }: DateRange) =>
		formatDateRange(start, end, locale, { dateStyle: 'medium' });

	function fields(current: DateRange | null): FormField[] {
		const entries: FormField[] = [];
		if (startName) entries.push({ name: startName, value: current?.start ?? '' });
		if (endName) entries.push({ name: endName, value: current?.end ?? '' });
		return entries;
	}
</script>

{#snippet entry(args: EntryArgs<DateRange>)}
	<RangeEntry {...args} {value} {locale} {classes} labels={entryLabels} />
{/snippet}

<PickerBase
	bind:value
	{locale}
	labels={{ dialog: 'Choose dates', ...labels }}
	{classes}
	strategy={rangeSelection}
	{formatLabel}
	{fields}
	entry={typedEntry ? entry : undefined}
	{...rest}
/>
