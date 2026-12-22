<script lang="ts">
	import Card from './Card.svelte';
	import Theme from '../Theme/Theme.svelte';
	let { onclick }: { onclick: (event: MouseEvent) => void } = $props();
</script>

<Theme>
	<Card {onclick}>
		<details><summary><span>Details</span></summary>Information</details>
		<button type="button">Action</button>
		<div contenteditable="plaintext-only"><span>Edit</span></div>
		<span data-slot="custom"></span>
		<p>Ordinary content</p>
	</Card>
</Theme>
