<script lang="ts" module>
	export type FormField = { name: string; value: string };

	export type EntryArgs<V> = {
		commit: (value: V) => void;
		reveal: (date: string) => void;
		isDateAllowed: (date: string) => boolean;
		isAllowed: (value: V) => boolean;
	};
</script>

<script lang="ts" generics="V">
	import { untrack, type Snippet } from 'svelte';
	import { createAttachmentKey } from 'svelte/attachments';
	import { ConstraintValidation } from '../internal/constraint-validation.svelte.js';
	import { announceChange } from '../internal/form-change.js';
	import { watchFormReset } from '../internal/form-reset.js';
	import { interactionProps } from '../internal/interaction.js';
	import { Popover } from '../internal/popover.svelte.js';
	import { Calendar, type CalendarLabels } from './calendar.svelte.js';
	import type { MonthGrid } from './month-grid.js';
	import { PeriodView, type PeriodCellState } from './period-view.svelte.js';
	import type { SelectionStrategy } from './selection.js';
	import type { CommonPickerProps, ElementProps, Preset, ResolvedPreset } from './types.js';

	const DEFAULT_LABELS: CalendarLabels = {
		previousMonth: 'Previous month',
		nextMonth: 'Next month',
		dialog: 'Choose date',
		inRange: 'in selected range',
		chooseYear: 'Choose year',
		chooseMonth: 'Choose month',
		previousYear: 'Previous year',
		nextYear: 'Next year'
	};
	const ROOT_KEY = createAttachmentKey();

	type Props = CommonPickerProps<V> & {
		strategy: SelectionStrategy<V>;
		formatLabel: (value: V) => string;
		fields: (value: V | null) => FormField[];
		entry?: Snippet<[EntryArgs<V>]>;
		minDays?: number;
		maxDays?: number;
	};

	let {
		value = $bindable(null),
		onchange,
		min,
		max,
		isDateDisabled,
		minDays,
		maxDays,
		months = 1,
		presets = [],
		locale = 'en-US',
		weekStartsOn,
		startView = 'day',
		labels,
		disabled = false,
		required = false,
		offset = 0,
		transition = false,
		classes = {},
		trigger,
		popup,
		header,
		grid,
		day,
		periodGrid,
		periodCell,
		presetList,
		strategy,
		formatLabel,
		fields,
		entry
	}: Props = $props();

	const id = $props.id();

	const validatedValue = $derived.by(() => {
		strategy.assertValid(value);
		return value;
	});
	const resolvedLabels = $derived({ ...DEFAULT_LABELS, ...labels });
	const constraints = $derived({ min, max, isDateDisabled, minDays, maxDays });
	const label = $derived(validatedValue === null ? '' : formatLabel(validatedValue));

	let root: HTMLElement | null = null;

	const popover = new Popover(id, () => calendar.reset(), {
		animated: () => transition,
		offset: () => offset,
		onEscape: () => periodView.back()
	});

	const validation = new ConstraintValidation({
		trigger: () => popover.triggerElement,
		required: () => required,
		disabled: () => disabled,
		empty: () => validatedValue === null
	});

	const calendar = new Calendar<V>(() => ({
		...constraints,
		strategy,
		value: validatedValue,
		months,
		locale,
		weekStartsOn,
		labels: resolvedLabels,
		rtl: () => root !== null && getComputedStyle(root).direction === 'rtl',
		commit,
		refine
	}));

	const periodView = new PeriodView(() => ({
		min,
		max,
		locale,
		anchor: () => (validatedValue === null ? null : strategy.anchor(validatedValue)),
		visibleMonth: () => calendar.grids[0].month,
		rtl: () => root !== null && getComputedStyle(root).direction === 'rtl',
		labels: resolvedLabels,
		onPickMonth: (month) => calendar.showMonth(month)
	}));

	let fieldElements = $state<HTMLInputElement[]>([]);

	function applyUserValue(next: V | null): void {
		const before = fields(validatedValue);
		value = next;
		fields(next).forEach((field, index) => {
			if (field.value !== before[index]?.value) announceChange(fieldElements[index]);
		});
		onchange?.(next);
	}

	function commit(next: V): void {
		if (disabled) return;
		applyUserValue(next);
		popover.close('commit');
	}

	function refine(next: V): void {
		if (disabled) return;
		applyUserValue(next);
	}

	function clear(): void {
		if (disabled) return;
		applyUserValue(null);
	}

	function selectPreset(preset: Preset<V>): void {
		const next = preset.value();
		if (strategy.isValueAllowed(next, constraints)) commit(next);
	}

	function attachRoot(element: HTMLElement) {
		root = element;
		calendar.setRoot(element);
		periodView.setRoot(element);
	}

	$effect(() => {
		if (!popover.open) return;
		untrack(() => {
			calendar.show();
			periodView.reset();
			if (startView === 'year') periodView.openYears();
		});
	});

	$effect(() => {
		if (disabled) untrack(() => popover.close('programmatic'));
	});

	const valueAtMount = untrack(() => value);

	$effect(() => {
		const element = popover.triggerElement;
		if (!element) return;
		return watchFormReset(element, () => {
			value = valueAtMount;
			validation.reset();
		});
	});

	$effect(() => {
		void validatedValue;
		untrack(() => calendar.syncToValue());
	});

	const triggerProps = $derived<ElementProps>({
		...popover.triggerProps,
		...validation.triggerProps,
		disabled,
		'data-disabled': disabled ? '' : undefined
	});
	const popupProps = $derived<ElementProps>({
		...popover.contentProps,
		'aria-label': resolvedLabels.dialog,
		'data-view': periodView.view,
		class: classes.popup,
		[ROOT_KEY]: attachRoot
	});
	const resolvedPresets = $derived<ResolvedPreset<V>[]>(
		presets.map((preset) => ({
			...preset,
			disabled: !strategy.isValueAllowed(preset.value(), constraints)
		}))
	);

	function titleOf(index: number): string {
		return periodView.view === 'day' ? calendar.grids[index].title : periodView.title;
	}

	function titlePropsOf(index: number): ElementProps {
		const base = { 'aria-live': 'polite', type: 'button' };
		if (periodView.view === 'year') return base;
		return {
			...base,
			'aria-label': `${resolvedLabels.chooseYear}, ${titleOf(index)}`,
			onclick: () => periodView.openYears(),
			...interactionProps
		};
	}

	function stepYearProps(delta: 1 | -1): ElementProps {
		return {
			type: 'button',
			'aria-label': delta < 0 ? resolvedLabels.previousYear : resolvedLabels.nextYear,
			onclick: () => periodView.stepYear(delta),
			...interactionProps
		};
	}

	function previousPropsOf(index: number): ElementProps | null {
		if (periodView.view === 'year') return null;
		if (periodView.view === 'month') return stepYearProps(-1);
		if (index !== 0) return null;
		return {
			type: 'button',
			'aria-label': resolvedLabels.previousMonth,
			onclick: () => calendar.previousMonth(),
			...interactionProps
		};
	}

	function nextPropsOf(index: number): ElementProps | null {
		if (periodView.view === 'year') return null;
		if (periodView.view === 'month') return stepYearProps(1);
		if (index !== calendar.grids.length - 1) return null;
		return {
			type: 'button',
			'aria-label': resolvedLabels.nextMonth,
			onclick: () => calendar.nextMonth(),
			...interactionProps
		};
	}

	function gridPropsOf(index: number): ElementProps {
		return { role: 'grid', 'aria-label': calendar.grids[index].title };
	}
</script>

{#snippet dayCell(date: string)}
	{@const props = calendar.dayProps(date)}
	{#if day}
		{@render day({ ...calendar.dayState(date), props })}
	{:else}
		<button {...props} class={classes.day}>{calendar.dayState(date).dayNumber}</button>
	{/if}
{/snippet}

{#snippet defaultHeader(index: number)}
	{@const previousProps = previousPropsOf(index)}
	{@const nextProps = nextPropsOf(index)}
	{@const titleProps = titlePropsOf(index)}
	<div class={classes.header}>
		{#if previousProps}
			<button {...previousProps} class={classes.nav}><span aria-hidden="true">‹</span></button>
		{/if}
		{#if periodView.view === 'year'}
			<div aria-live="polite" class={classes.title}>{titleOf(index)}</div>
		{:else}
			<button {...titleProps} class={classes.title}>{titleOf(index)}</button>
		{/if}
		{#if nextProps}
			<button {...nextProps} class={classes.nav}><span aria-hidden="true">›</span></button>
		{/if}
	</div>
{/snippet}

{#snippet defaultGrid(monthGrid: MonthGrid, index: number)}
	<table {...gridPropsOf(index)} class={classes.grid}>
		<thead>
			<tr>
				{#each monthGrid.weekdays as weekday (weekday.long)}
					<th scope="col" abbr={weekday.long} class={classes.weekday}>{weekday.short}</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each monthGrid.weeks as week, weekIndex (weekIndex)}
				<tr>
					{#each week as date, column (column)}
						<td class={classes.cell}>
							{#if date}{@render dayCell(date)}{/if}
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
{/snippet}

{#snippet monthHeader(index: number)}
	{#if header}
		{@render header({
			view: periodView.view,
			title: titleOf(index),
			titleProps: titlePropsOf(index),
			previousProps: previousPropsOf(index),
			nextProps: nextPropsOf(index)
		})}
	{:else}
		{@render defaultHeader(index)}
	{/if}
{/snippet}

{#snippet periodCellOf(cell: PeriodCellState)}
	{@const props = periodView.cellProps(cell)}
	{#if periodCell}
		{@render periodCell({ ...cell, props })}
	{:else}
		<button {...props} class={classes.periodCell}>{cell.label}</button>
	{/if}
{/snippet}

{#snippet periodBody(view: 'year' | 'month')}
	<div class={classes.month}>
		{@render monthHeader(0)}
		{#if periodGrid}
			{@render periodGrid({
				view,
				rows: periodView.rows,
				props: periodView.gridProps(),
				renderCell: periodCellOf
			})}
		{:else}
			<table {...periodView.gridProps()} class={classes.periodGrid}>
				<tbody>
					{#each periodView.rows as row, rowIndex (rowIndex)}
						<tr>
							{#each row as cell (cell.value)}
								<td class={classes.cell}>{@render periodCellOf(cell)}</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	</div>
{/snippet}

{#snippet body()}
	{@render entry?.({
		commit,
		reveal: (date) => calendar.reveal(date),
		isDateAllowed: (date) => !strategy.isDisabled(date, null, constraints),
		isAllowed: (next) => strategy.isValueAllowed(next, constraints)
	})}
	<div class={classes.body}>
		{#if presets.length > 0}
			{#if presetList}
				{@render presetList({ presets: resolvedPresets, select: selectPreset })}
			{:else}
				<div class={classes.presets}>
					{#each resolvedPresets as preset (preset.label)}
						<button
							type="button"
							class={classes.preset}
							disabled={preset.disabled}
							onclick={() => selectPreset(preset)}
							{...interactionProps}
						>
							{preset.label}
						</button>
					{/each}
				</div>
			{/if}
		{/if}
		{#if periodView.view !== 'day'}
			{@render periodBody(periodView.view)}
		{:else}
			<!-- Keyed by position: keyed by month, navigating destroys the arrow buttons and drops their focus. -->
			{#each calendar.grids as monthGrid, index (index)}
				<div class={classes.month}>
					{@render monthHeader(index)}
					{#if grid}
						{@render grid({
							month: monthGrid.month,
							weekdays: monthGrid.weekdays,
							weeks: monthGrid.weeks,
							props: gridPropsOf(index),
							renderDay: dayCell
						})}
					{:else}
						{@render defaultGrid(monthGrid, index)}
					{/if}
				</div>
			{/each}
		{/if}
	</div>
{/snippet}

{#if trigger}
	{@render trigger({
		props: triggerProps,
		label,
		value: validatedValue,
		open: popover.open,
		clear
	})}
{:else}
	<button {...triggerProps} class={classes.trigger}>{label || resolvedLabels.dialog}</button>
{/if}

{#if required && !disabled}
	<!-- Hidden inputs are never validated, so required needs a real control. It has no name: the
	     hidden inputs below still carry the submitted values. -->
	<input type="text" required autocomplete="off" value={label} {...validation.controlProps} />
{/if}

{#if popover.mounted}
	{#if popup}
		{@render popup({ props: popupProps, content: body })}
	{:else}
		<div {...popupProps}>{@render body()}</div>
	{/if}
{/if}

{#if !disabled}
	{#each fields(validatedValue) as field, index}
		<input bind:this={fieldElements[index]} type="hidden" name={field.name} value={field.value} />
	{/each}
{/if}
