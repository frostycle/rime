<script lang="ts">
	import Switch from '../Switch.svelte';
</script>

<Switch id="wifi" label="Wi-Fi">
	{#snippet description()}<ul><li>Join known networks</li></ul>{/snippet}
</Switch>
