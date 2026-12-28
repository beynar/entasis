<script lang="ts">
	// What the server sends, next to what becomes of it: the second one is the same markup, handed
	// over to the component a moment later, as when a page loads.
	import { getAllContexts, hydrate, unmount, untrack } from 'svelte';
	import {
		Background,
		type BackgroundShape,
		type BackgroundTexture
	} from '$lib/components/Background/index.js';
	import Button from '$lib/components/Button/Button.svelte';
	import Stack from '$lib/components/Stack/Stack.svelte';

	let {
		shape,
		texture,
		paused
	}: { shape: BackgroundShape; texture?: BackgroundTexture; paused: boolean } = $props();

	/** How long the page takes to load here: enough to look at what was sent. */
	const LOADING_MS = 1500;
	const context = getAllContexts();
	const settings = $derived({ shape, texture });
	let sent = $state.raw<{ html: string; of: typeof settings }>();
	let failed = $state(false);
	let loads = $state(0);
	let running = $state(false);

	$effect(() => {
		const of = settings;
		const controller = new AbortController();
		const query = new URLSearchParams({ shape: of.shape, texture: of.texture ?? 'none' });
		fetch(`/api/background?${query}`, { signal: controller.signal })
			.then(async (response) => {
				if (!response.ok) throw new Error(response.statusText);
				sent = { html: await response.text(), of };
				failed = false;
			})
			.catch(() => {
				if (!controller.signal.aborted) failed = true;
			});
		return () => controller.abort();
	});

	const load = (node: HTMLElement) => {
		void loads;
		if (!sent) return;
		const { html, of } = sent;
		untrack(() => (running = false));
		node.innerHTML = html;
		let instance: ReturnType<typeof hydrate> | undefined;
		const timer = setTimeout(() => {
			instance = hydrate(Background, {
				target: node,
				context,
				props: {
					...of,
					entrance: false,
					class: 'h-64 rounded-xl',
					get paused() {
						return paused;
					}
				}
			});
			running = true;
		}, LOADING_MS);
		return () => {
			clearTimeout(timer);
			if (instance) unmount(instance);
			node.replaceChildren();
		};
	};
</script>

<Stack gap="md" class="w-full">
	<div class="grid w-full gap-4 md:grid-cols-2">
		<figure class="min-w-0">
			<div class="h-64">
				<!-- Our own component, rendered by our own server. -->
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				{@html sent?.html ?? ''}
			</div>
			<figcaption class="text-neutral/70 mt-2 text-sm">
				{failed ? 'The server did not answer.' : 'Sent by the server: an SVG, no script'}
			</figcaption>
		</figure>
		<figure class="min-w-0">
			<div class="h-64" {@attach load}></div>
			<figcaption class="text-neutral/70 mt-2 text-sm" aria-live="polite">
				{running ? 'Drawn by the browser, in its place' : 'The page is loading…'}
			</figcaption>
		</figure>
	</div>
	<Button variant="outline" class="self-start" onclick={() => loads++}>Load again</Button>
</Stack>
