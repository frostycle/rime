<script lang="ts">
	import Switch from '../Switch.svelte';
	import type { SwitchProps } from '../types.js';

	let props: Partial<SwitchProps> = $props();
	let checked = $state(false);
</script>

<form>
	<Switch id="wifi" label="Wi-Fi" name="wifi" bind:checked {...props} />
</form>
<button type="button" onclick={() => (checked = !checked)}>Flip</button>
