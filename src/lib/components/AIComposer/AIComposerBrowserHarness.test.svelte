<script lang="ts">
	// Harness for `aiComposer.browser.test.ts`: the composer at a desktop or a phone width, with a
	// direct `onSubmit`, a busy queue, a long model name in the footer, inside AIConversation (a
	// suggestion fills the shared input and focuses the editor), and inside AIChat.
	import Theme from '../Theme/Theme.svelte';
	import AIChat from '../AIChat/AIChat.svelte';
	import AIConversation from '../AIConversation/AIConversation.svelte';
	import AIModelSelector from '../AIModelSelector/AIModelSelector.svelte';
	import AIComposer from './AIComposer.svelte';
	import type {
		AIComposerHandle,
		AIComposerQueuedMessage,
		AIComposerSubmitPayload
	} from './aiComposer.props.js';

	let {
		scenario = 'submit',
		width = 720,
		fail = false,
		busy = false,
		voiceInput = false,
		maxTokens,
		queue = $bindable<AIComposerQueuedMessage[]>([]),
		onSubmit
	}: {
		scenario?: 'submit' | 'footer' | 'chat' | 'conversation';
		width?: number;
		fail?: boolean;
		busy?: boolean;
		voiceInput?: boolean;
		maxTokens?: number;
		queue?: AIComposerQueuedMessage[];
		onSubmit?: (payload: AIComposerSubmitPayload) => unknown;
	} = $props();

	let composer: AIComposerHandle | undefined = $state();
	let conversationInput = $state('');
	const models = [
		{
			id: 'long',
			label: 'Entasis Research Ultra Long Context Preview',
			provider: 'Entasis',
			contextWindow: 1_000_000
		},
		{ id: 'fast', label: 'Fast', provider: 'Entasis', contextWindow: 128_000 }
	];

	async function submit(payload: AIComposerSubmitPayload): Promise<void | boolean> {
		const answer = await onSubmit?.(payload);
		await new Promise((resolve) => setTimeout(resolve, 20));
		if (fail) throw new Error('The endpoint is unavailable.');
		if (answer === false) return false;
	}
</script>

<Theme>
	<div data-testid="host" style:width={`${width}px`} style:height="560px">
		{#if scenario === 'chat'}
			<AIChat {models} {maxTokens} suggestions={['Add owners']} />
		{:else if scenario === 'conversation'}
			<AIConversation bind:currentInput={conversationInput}>
				<AIComposer bind:this={composer} />
			</AIConversation>
			<button
				type="button"
				onclick={() => {
					conversationInput = 'Identify failure states';
					composer?.focus();
				}}
			>
				Fill suggestion
			</button>
		{:else}
			<AIComposer
				bind:this={composer}
				bind:queue
				{busy}
				{voiceInput}
				fileDropzone
				accept={['image/*', '.pdf']}
				commands={[
					{ id: 'summarize', label: 'Summarize', description: 'Summarize selected context.' }
				]}
				references={{
					items: [
						{ id: 'brief', label: 'brief.md', description: 'Launch brief', path: 'docs/brief.md' }
					]
				}}
				onSubmit={submit}
				onStop={() => {}}
			>
				{#snippet modelSelector()}
					{#if scenario === 'footer'}
						<AIModelSelector {models} defaultValue="long" />
					{/if}
				{/snippet}
			</AIComposer>
			<button type="button" onclick={() => composer?.submit('From a suggestion')}>
				Submit suggestion
			</button>
			<button type="button" onclick={() => composer?.focus()}>Focus composer</button>
			<button type="button" onclick={() => composer?.insertText('@')}>Insert @</button>
			<button
				type="button"
				onclick={() => composer?.insertMention({ id: 'ada', label: 'Ada Lovelace' })}
			>
				Insert mention
			</button>
			<button
				type="button"
				onclick={() =>
					composer?.insertToken({
						kind: 'file',
						id: 'f1',
						label: 'brief.md',
						path: 'docs/brief.md'
					})}
			>
				Insert token
			</button>
		{/if}
	</div>
</Theme>
