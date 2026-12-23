<script lang="ts">
	import type { Density } from '$lib/types/theme.js';
	import type { ThemeRadius } from '$lib/tailwind/scales.js';
	import Button from '../Button/Button.svelte';
	import Card from '../Card/Card.svelte';
	import Chip from '../Chip/Chip.svelte';
	import Dialog from '../Dialog/Dialog.svelte';
	import FloatingWindow from '../FloatingWindow/FloatingWindow.svelte';
	import TextInput from '../Form/TextInput/TextInput.svelte';
	import PopupMenu from '../PopupMenu/PopupMenu.svelte';
	import Theme from '../Theme/Theme.svelte';
	import ThemeScope from './ThemeScope.svelte';

	let {
		radius,
		density,
		outerRadius,
		outerDensity,
		pinned,
		floating = false
	}: {
		radius?: ThemeRadius;
		density?: Density;
		outerRadius?: ThemeRadius;
		outerDensity?: Density;
		pinned?: string;
		floating?: boolean;
	} = $props();
	const menu = { items: [{ type: 'option' as const, title: 'Rename' }] };
</script>

<Theme
	forcedTheme="light"
	designTokens={{
		light: {
			radius: 'normal',
			components: { button: { radius: pinned }, chip: { radius: pinned } }
		}
	}}
>
	<div id="page">
		<Button>Page</Button>
		<Card>Page</Card>
	</div>
	<ThemeScope radius={outerRadius} density={outerDensity} id="outer">
		<ThemeScope {radius} {density} as="section" id="zone" class="grid" style="color: red">
			<Button>Zone</Button>
			<Card>Zone</Card>
			<Card density="comfortable">Own</Card>
			<div id="chip"><Chip>Chip</Chip></div>
			<TextInput id="company" label="Company" />
			<PopupMenu trigger={{ content: 'Actions' }} {menu} />
			<Dialog title="Edit" trigger={{ content: 'Edit' }} responsive={false}>
				<div id="in-dialog" class="rounded-md">Name</div>
			</Dialog>
			<FloatingWindow title="Notes" open={floating}>Notes</FloatingWindow>
		</ThemeScope>
	</ThemeScope>
</Theme>
