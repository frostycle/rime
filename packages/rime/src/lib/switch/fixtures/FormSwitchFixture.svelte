<script lang="ts">
	import Switch from '../Switch.svelte';
	import type { SwitchProps } from '../types.js';

	let { checked = $bindable(false), ...props }: Partial<SwitchProps> = $props();
	let submitted = $state(0);
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		submitted++;
	}}
>
	<Switch id="wifi" label="Wi-Fi" description="Join known networks" bind:checked {...props} />
	<output data-testid="submitted">{submitted}</output>
</form>
