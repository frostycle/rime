<script lang="ts">
	import Switch from '../Switch.svelte';

	let { save }: { save: (checked: boolean) => Promise<void> } = $props();
	let checked = $state(false);

	async function onchange(next: boolean): Promise<void> {
		try {
			await save(next);
		} catch {
			checked = !next;
		}
	}
</script>

<Switch id="wifi" label="Wi-Fi" bind:checked {onchange} />
