<script lang="ts">
	import Switch from '../Switch.svelte';

	let { formId = 'settings', showForm = false }: { formId?: string; showForm?: boolean } = $props();
</script>

<Switch id="wifi" label="Wi-Fi" name="wifi" form={formId} checked />
{#if showForm}
	<form id="settings"></form>
	<form id="other"></form>
{/if}
