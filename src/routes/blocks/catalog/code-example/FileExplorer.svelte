<script lang="ts">
	import { Heading } from 'entasis/heading';
	import { Button } from 'entasis/button';
	import { Code } from 'entasis/code';
	let selected = $state(0);
	const files = [
		{
			name: 'Counter.svelte',
			language: 'svelte',
			note: 'The component owns the interactive state.',
			code: "<script>\n  import { Button } from 'entasis/button';\n  let count = $state(0);\n\u003c/script>\n\n<Button onclick={() => count += 1}>\n  Count: {count}\n</Button>"
		},
		{
			name: 'counter.css',
			language: 'css',
			note: 'Theme tokens let the interface adapt to its host.',
			code: '.counter {\n  display: flex;\n  gap: var(--space-lg);\n  color: var(--color-neutral);\n}'
		},
		{
			name: 'README.md',
			language: 'markdown',
			note: 'Documentation explains how a component is intended to be used.',
			code: '# Counter\n\nA local click counter composed with Entasis Button.\n\nClick to increment the displayed value.'
		}
	];
</script>

<section class="gap-xl p-xl text-neutral mx-auto flex w-full max-w-6xl flex-col">
	<header class="gap-lg flex flex-col">
		<p class="text-primary-readable text-xs font-semibold tracking-widest uppercase">
			Anatomy of a component
		</p>
		<Heading size="h2" weight="bold">Small files. Clear responsibilities.</Heading>
	</header>
	<div class="border-neutral/15 grid overflow-hidden rounded-lg border md:grid-cols-[13rem_1fr]">
		<nav aria-label="Example files" class="gap-sm p-lg bg-surface-recessed flex flex-col">
			<span class="mb-lg text-neutral/65 text-xs tracking-widest uppercase">
				counter/
			</span>{#each files as file, i (file.name)}<Button
					variant={selected === i ? 'soft' : 'ghost'}
					color={selected === i ? 'primary' : 'neutral'}
					onclick={() => (selected = i)}
					class="justify-start"
				>
					{file.name}
				</Button>{/each}
		</nav>
		<div class="p-lg min-w-0">
			<Code
				code={files[selected].code}
				language={files[selected].language}
				title={files[selected].name}
				showLineNumbers
			/>
			<p class="mt-lg text-neutral/70 text-sm">{files[selected].note}</p>
		</div>
	</div>
</section>
