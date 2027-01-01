<script lang="ts">
	import Theme from '../Theme/Theme.svelte';
	import VoiceInput from '../Form/VoiceInput/VoiceInput.svelte';
	import Markdown from './Markdown.svelte';

	let { content }: { content: string } = $props();
</script>

<Theme>
	<div data-testid="text"><Markdown {content} /></div>
	<div style="width: 300px"><VoiceInput label="Note" /></div>
</Theme>
