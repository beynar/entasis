<script lang="ts">
	import { Chip } from 'entasis/chip';
	import { proposals } from './proposals.js';
	import Preview from './Preview.svelte';
</script>

<svelte:head><title>Backlog · Entasis</title></svelte:head>

<main class="text-neutral mx-auto max-w-5xl pb-20">
	<header class="gap-sm grid">
		<div class="gap-md flex items-center">
			<h1 class="text-3xl font-semibold tracking-tight">Backlog</h1>
			<Chip size="small" variant="soft">{proposals.length} to do</Chip>
		</div>
		<p class="text-neutral/70">
			Component ideas for Entasis. These sketches show how each one could work.
		</p>
	</header>
	<ol class="gap-lg mt-8 grid list-none p-0">
		{#each proposals as item, index (item.id)}
			<li
				id={item.id}
				class="border-neutral-muted bg-surface grid scroll-mt-24 items-center overflow-hidden rounded-md border sm:grid-cols-2"
			>
				<div class="gap-sm p-xl grid">
					<div class="gap-sm text-neutral/70 flex items-center text-xs font-medium">
						<span class="size-3 rounded-full border border-dashed" aria-hidden="true"></span>
						To do <span aria-hidden="true">·</span>
						{String(index + 1).padStart(2, '0')}
					</div>
					<h2 class="text-xl font-semibold tracking-tight">
						<a class="hover:underline" href="#{item.id}">{item.name}</a>
					</h2>
					<p class="text-neutral/70 text-sm leading-relaxed">{item.description}</p>
				</div>
				<div class="dotted-grid bg-neutral/5 p-lg flex items-center justify-center self-stretch">
					<Preview {item} />
				</div>
			</li>
		{/each}
	</ol>
</main>
