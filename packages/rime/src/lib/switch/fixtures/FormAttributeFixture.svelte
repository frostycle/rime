<script lang="ts">
	import Switch from '../Switch.svelte';
	import type { SwitchProps } from '../types.js';

	let props: Partial<SwitchProps> = $props();
</script>

<form id="settings"></form>
<Switch id="wifi" label="Wi-Fi" name="wifi" form="settings" {...props} />
