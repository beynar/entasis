<script lang="ts">
	// Harness for `aiReview.browser.test.ts`.
	import AIChat from './AIChat/AIChat.svelte';
	import AIReasoning from './AIReasoning/AIReasoning.svelte';
	import AudioPlayer from './AudioPlayer/AudioPlayer.svelte';
	import DocumentViewer from './DocumentViewer/DocumentViewer.svelte';
	import RichTextInput from './RichTextInput/RichTextInput.svelte';
	import Theme from './Theme/Theme.svelte';
	import VideoPlayer from './VideoPlayer/VideoPlayer.svelte';

	let {
		scenario,
		src = '',
		reasoning = false,
		password,
		onSubmit
	}: {
		scenario:
			'stop' | 'trigger' | 'link' | 'link-hover' | 'audio' | 'video' | 'reasoning' | 'sheets';
		src?: string;
		reasoning?: boolean;
		password?: string;
		onSubmit?: () => void;
	} = $props();

	const workbook = new Uint8Array([1]);
	let streaming = $state(true);
	let text = $state('some words here');
	let currentTime = $state(5);
</script>

<Theme>
	{#if scenario === 'stop'}
		<div style="height: 400px; display: flex">
			<AIChat
				class="h-full w-full"
				bind:streaming
				messages={[{ id: 'u', role: 'user', content: 'Go on' }]}
				onStop={() => (streaming = false)}
				{onSubmit}
			/>
		</div>
	{:else if scenario === 'trigger'}
		<RichTextInput
			label="Editor"
			toolbar="none"
			triggers={{ '/': { items: [{ id: 'fix', label: 'Fix' }] } }}
			submitShortcut="enter"
			onSubmitShortcut={onSubmit}
		/>
	{:else if scenario === 'link' || scenario === 'link-hover'}
		<form
			onsubmit={(event) => {
				event.preventDefault();
				onSubmit?.();
			}}
		>
			<RichTextInput
				bind:value={text}
				label="Editor"
				toolbar={scenario === 'link' ? 'fixed' : 'hover'}
			/>
		</form>
		<output>{text}</output>
		<button>Elsewhere</button>
	{:else if scenario === 'audio'}
		<AudioPlayer {src} bind:currentTime />
		<output>{currentTime}</output>
	{:else if scenario === 'video'}
		<VideoPlayer {src} />
	{:else if scenario === 'reasoning'}
		<AIReasoning content="Plan" streaming={reasoning} defaultOpen={false} autoCloseDelay={0} />
	{:else if scenario === 'sheets'}
		<div style="height: 400px">
			<DocumentViewer src={workbook} {password} format="xlsx" sheet={2} />
		</div>
	{/if}
</Theme>
