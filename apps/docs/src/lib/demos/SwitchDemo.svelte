<script lang="ts">
	import { demoCard } from '#lib/styles.js';
	import { Switch } from '@frostycle/rime/switch';
	import { switchClasses } from './switch-classes.js';

	const settings = $state([
		{ id: 'wifi', label: 'Wi-Fi', description: 'Join known networks automatically.', checked: true },
		{ id: 'bluetooth', label: 'Bluetooth', description: 'Let nearby devices find this one.', checked: false },
		{ id: 'airplane', label: 'Airplane mode', description: 'Turn off every radio at once.', checked: false }
	]);

	let status = $state('Saved: nothing yet');
</script>

<div class={demoCard}>
	<div class="divide-y divide-line">
		{#each settings as setting (setting.id)}
			<Switch
				id="setting-{setting.id}"
				label={setting.label}
				description={setting.description}
				bind:checked={setting.checked}
				onchange={(checked) => (status = `Saved: ${setting.label} ${checked ? 'on' : 'off'}`)}
				classes={switchClasses}
			/>
		{/each}
	</div>
	<p class="m-0 mt-2 text-sm text-fg-muted">
		<output class="font-mono text-[13px] text-fg">{status}</output>
	</p>
</div>
