<script lang="ts">
	import CodeBlock from '#lib/components/CodeBlock.svelte';
	import DocSection from '#lib/components/DocSection.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ReferenceSections from '#lib/components/ReferenceSections.svelte';
	import SwitchDemo from '#lib/demos/SwitchDemo.svelte';
	import switchClasses from '#lib/demos/switch-classes.ts?raw';
	import { switchReference } from '#lib/reference/switch.js';
	import { inlineCode, prose } from '#lib/styles.js';

	const usage = `<script>
	import { Switch } from '@frostycle/rime/switch';

	let wifi = $state(true);
<\/script>

<Switch
	label="Wi-Fi"
	description="Join known networks automatically."
	bind:checked={wifi}
	onchange={(checked) => saveSetting('wifi', checked)}
/>`;

	const iconOnly = `<Switch aria-label="Mute" bind:checked={muted}>
	{#snippet thumb({ checked })}
		<MuteIcon off={!checked} />
	{/snippet}
</Switch>`;

	const forms = `<form method="POST">
	<Switch label="Email me a weekly summary" name="digest" value="weekly" />
	<button>Save</button>
</form>`;
</script>

<svelte:head>
	<title>Switch | Rime</title>
</svelte:head>

<PageHeader title="Switch">
	{#snippet lede()}
		An on/off toggle for settings. It renders a <code class={inlineCode}>button</code> with the switch role, and wires
		its label and description for you.
	{/snippet}
</PageHeader>

<DocSection id="demo" title="Live demo">
	<p class={prose}>A settings list that saves each change as it happens. Click a switch or its label.</p>
	<div class="mt-4"><SwitchDemo /></div>
</DocSection>

<DocSection id="usage" title="Usage">
	<p class={prose}>
		Pass <code class={inlineCode}>label</code> and <code class={inlineCode}>description</code> as text or as snippets.
		The label is a real <code class={inlineCode}>&lt;label for&gt;</code>, so clicking it toggles the switch once.
		The description is announced after the name.
	</p>
	<div class="mt-4"><CodeBlock code={usage} label="Switch usage" /></div>
</DocSection>

<DocSection id="icon-only" title="Icon-only switches">
	<p class={prose}>
		Without a visible label, name the switch with <code class={inlineCode}>aria-label</code>. The
		<code class={inlineCode}>thumb</code> snippet replaces the default thumb with your own content.
	</p>
	<div class="mt-4"><CodeBlock code={iconOnly} label="Icon-only switch" /></div>
</DocSection>

<DocSection id="forms" title="Forms">
	<p class={prose}>
		With a <code class={inlineCode}>name</code>, the switch submits <code class={inlineCode}>value</code> while it is
		on and nothing while it is off, the same as a checkbox. Enter submits the form, and a form reset puts the switch
		back to how it was on mount.
	</p>
	<div class="mt-4"><CodeBlock code={forms} label="Switch in a form" /></div>
</DocSection>

<DocSection id="styling" title="Styling">
	<p class={prose}>
		The demo's classes. The switch button draws the track and the thumb slides on
		<code class={inlineCode}>data-checked</code>.
	</p>
	<div class="mt-4"><CodeBlock code={switchClasses} label="Switch classes" /></div>
</DocSection>

<ReferenceSections reference={switchReference} name="Switch">
	{#snippet snippetsNote()}
		<p class={prose}>
			<code class={inlineCode}>thumb</code> renders inside the button, so it takes no
			<code class={inlineCode}>props</code> to spread.
		</p>
	{/snippet}
</ReferenceSections>
