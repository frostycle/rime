<script lang="ts">
	import Switch from '../Switch.svelte';

	let { saveDisabled = false }: { saveDisabled?: boolean } = $props();
</script>

<form>
	<Switch id="wifi" label="Wi-Fi" />
	<button type="button">Cancel</button>
	<button name="intent" value="save" disabled={saveDisabled}>Save</button>
	<button name="intent" value="delete">Delete</button>
</form>
