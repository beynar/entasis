<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { Accordion } from 'entasis/accordion';
	import { AvatarGroup } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { Card } from 'entasis/card';
	import { Tabbar } from 'entasis/tabbar';
	import { TextInput } from 'entasis/text-input';
	import { arrowRightIcon } from 'entasis/icons/arrowRight';
	import { bookOpenIcon } from 'entasis/icons/bookOpen';
	import { chatCircleTextIcon } from 'entasis/icons/chatCircleText';
	import { chatsCircleIcon } from 'entasis/icons/chatsCircle';
	import { magnifyingGlassIcon } from 'entasis/icons/magnifyingGlass';
	import { usersThreeIcon } from 'entasis/icons/usersThree';
	import type { Headline, SectionDensity, Tone } from '../../engine/levers.js';
	import type { Params } from '../../engine/types.js';
	import SectionHeader from '../SectionHeader.svelte';
	import SectionShell from '../SectionShell.svelte';
	import { faqs, photoOf, team } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { faqCategories, supportChannels, type FaqEntry } from './copy.js';

	let { params }: { params: Params } = $props();
	const kit = useSectionKit();
	const uid = $props.id();

	const tone = $derived(params.tone as Tone);
	const density = $derived(params.density as SectionDensity);
	const layout = $derived(params.layout as 'centered' | 'split' | 'categories');
	const nav = $derived(params.nav as 'tabs' | 'sidebar' | 'pills');
	const support = $derived(params.support as 'none' | 'card' | 'bar' | 'channels');
	const style = $derived(params.style as 'classic' | 'outline' | 'card');
	const sorted = $derived(layout === 'categories');
	const sidebar = $derived(sorted && nav === 'sidebar');
	// Centring follows the layout: a centred column, or centred pills over the topics.
	const center = $derived(layout === 'centered' || (sorted && nav === 'pills'));
	const navCols = $derived(support === 'card' ? 4 : 3);
	const questions = $derived(faqs.slice(0, Number(params.count)));
	// The people who answer support, with faces from the portrait set rather than initials.
	const people = team
		.slice(0, 4)
		.map((person, index) => ({ name: person.name, src: photoOf('portrait', index) }));
	const icons: Snippet[] = [bookOpenIcon, usersThreeIcon, chatsCircleIcon];

	let chosen = $state<string | null>(null);
	let query = $state('');
	const activeIndex = $derived(
		Math.max(
			0,
			faqCategories.findIndex((category) => category.id === chosen)
		)
	);
	const active = $derived(faqCategories[activeIndex]);
	const needle = $derived(params.search ? query.trim().toLowerCase() : '');
	// A search reads everything the section holds: every topic when sorted, the column otherwise.
	const pool = $derived(
		sorted ? faqCategories.flatMap((category) => category.questions) : questions
	);
	const results = $derived(
		needle
			? pool.filter((entry) => `${entry.title} ${entry.content}`.toLowerCase().includes(needle))
			: []
	);
	const topics = faqCategories.map((category) => ({ value: category.id, label: category.label }));
</script>

{#snippet header(align: 'start' | 'center')}
	<SectionHeader
		{align}
		headline={params.headline as Headline}
		title={sorted ? 'Everything you might ask, sorted.' : 'Questions, answered.'}
		body={sorted
			? 'Pick a topic, or search them all. If the answer is not here, a person is.'
			: 'What teams ask before they move their planning to Meridian, answered by the people who reply to support.'}
	>
		{#if params.search && layout === 'centered'}
			<div class="pt-sm w-full max-w-lg self-center">{@render search(kit.step(1))}</div>
		{/if}
	</SectionHeader>
{/snippet}

{#snippet search(size: 'small' | 'normal' | 'large')}
	<div role="search" class="w-full">
		<TextInput
			type="text"
			placeholder={sorted ? 'Search every question' : 'Search answers'}
			prefix={magnifyingGlassIcon}
			{size}
			value={query}
			onValueChange={(value) => (query = String(value ?? ''))}
			class="w-full"
			inputAttrs={{
				'aria-label': 'Search questions',
				enterkeyhint: 'search',
				'aria-controls': `${uid}-answers`
			}}
		/>
	</div>
{/snippet}

<!-- An answer reads a step quieter than its question, as body copy under a title does. -->
{#snippet accordion(entries: FaqEntry[])}
	<Accordion
		items={entries}
		variant={style}
		{density}
		size={kit.step(1)}
		icon="plus-minus"
		headingLevel={3}
		defaultValue={[entries[0].id]}
		theme={{ content: { base: 'text-neutral/70 text-pretty' } }}
	/>
{/snippet}

{#snippet status()}
	<p class="text-neutral/70 text-sm {center ? 'text-center' : ''}" aria-live="polite">
		{results.length === 0
			? `Nothing matches “${query.trim()}” yet. Try another word, or ask us.`
			: `${results.length} ${results.length === 1 ? 'answer' : 'answers'} for “${query.trim()}”`}
	</p>
{/snippet}

{#snippet answers()}
	<div id="{uid}-answers" class="gap-lg flex flex-col">
		{#if needle}
			{@render status()}
			{#if results.length}
				{#key needle}
					{@render accordion(results)}
				{/key}
			{/if}
		{:else if sorted}
			<div
				role="tabpanel"
				id="{uid}-panel-{activeIndex}"
				aria-labelledby={sidebar
					? `${uid}-tab-${activeIndex} ${uid}m-tab-${activeIndex}`
					: `${uid}-tab-${activeIndex}`}
				class="gap-md flex flex-col"
			>
				<div class="gap-md flex items-baseline justify-between">
					<h3 class="text-lg font-semibold">{active.label}</h3>
					<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase tabular-nums">
						{active.questions.length} answers
					</span>
				</div>
				{#key active.id}
					{@render accordion(active.questions)}
				{/key}
			</div>
		{:else}
			{@render accordion(questions)}
		{/if}
	</div>
{/snippet}

{#snippet topicNav(vertical: boolean)}
	<!-- Tabs always pack from the start: centred pills are centred by their row, which they fit on
	     a desktop, and a phone scrolls an overflowing row from its first topic instead of clipping it. -->
	<Tabbar
		id={vertical ? uid : `${uid}m`}
		controlsPanels={(index) => (index === activeIndex ? `${uid}-panel-${index}` : undefined)}
		label="Question topics"
		items={topics}
		value={active.id}
		onValueChange={({ value }) => {
			chosen = value;
			query = '';
		}}
		orientation={vertical ? 'vertical' : 'horizontal'}
		position={vertical ? 'left' : 'top'}
		variant={nav === 'tabs' ? 'underline' : 'pill'}
		size={kit.size}
		color={kit.accent}
		fullWidth={vertical}
		scrollFade={!vertical}
		alignment="start"
		theme={vertical ? { tab: { base: 'justify-start' } } : undefined}
	/>
{/snippet}

{#snippet supportCard()}
	<!-- A raised card steps off every tone, and its surface keeps the avatar rings apart. -->
	<Card {density} class="text-neutral">
		<div class="gap-lg flex flex-col items-start">
			<AvatarGroup size={kit.stack(0)} items={people.slice(0, 3)} />
			<div class="gap-xs flex flex-col">
				<h3 class="text-base font-semibold">Still have a question?</h3>
				<p class="text-neutral/70 text-sm text-pretty">
					Real people reply every weekday, usually within two hours.
				</p>
			</div>
			<Button
				href={resolve('/blocks/generative')}
				size={kit.step(-1)}
				{...kit.quiet()}
				prefix={chatCircleTextIcon}
			>
				Talk to support
			</Button>
		</div>
	</Card>
{/snippet}

{#snippet supportBar()}
	<!-- Under the answers the card turns into one row: who answers, what to expect, the way in. -->
	<Card {density} class="text-neutral">
		<div class="gap-lg flex flex-wrap items-center justify-between">
			<div class="gap-md flex items-center">
				<AvatarGroup size={kit.stack(0)} items={people} />
				<div class="flex flex-col">
					<h3 class="text-base font-semibold">Still have a question?</h3>
					<p class="text-neutral/70 text-sm text-pretty">
						The median first reply is under two hours.
					</p>
				</div>
			</div>
			<Button
				href={resolve('/blocks/generative')}
				size={kit.size}
				{...kit.action()}
				prefix={chatCircleTextIcon}
			>
				Talk to support
			</Button>
		</div>
	</Card>
{/snippet}

{#snippet channel(item: (typeof supportChannels)[number], index: number, row: boolean)}
	<!-- In a column a channel runs as a row, its icon beside the copy, so three stay short. -->
	<div class="flex h-full items-start {row ? 'gap-md flex-row' : 'gap-lg flex-col'}">
		<span
			class="bg-primary-muted text-primary-muted-readable grid size-10 shrink-0 place-items-center rounded-md text-lg"
			aria-hidden="true"
		>
			{@render icons[index]()}
		</span>
		<div class="{row ? 'gap-sm' : 'gap-md'} flex flex-1 flex-col items-start">
			<div class="gap-xs flex flex-1 flex-col">
				<!-- Beside the 40px tile, the title's first line centres on it. -->
				<h3 class="text-base font-semibold {row ? 'pt-[calc((2.5rem_-_1lh)/2)]' : ''}">
					{item.title}
				</h3>
				<p class="text-neutral/70 text-sm text-pretty">{item.body}</p>
			</div>
			<a
				href={resolve('/blocks/generative')}
				class="text-primary-readable gap-xs inline-flex items-center text-sm font-medium hover:underline"
			>
				{item.action}
				{@render arrowRightIcon()}
			</a>
		</div>
	</div>
{/snippet}

{#snippet channels(cols: 1 | 3)}
	<div class="gap-lg flex flex-col {cols === 3 && center ? 'items-center' : ''}">
		<span class="text-neutral/70 font-mono text-xs tracking-widest uppercase">
			More ways to get help
		</span>
		{#if cols === 1}
			<!-- In a column the three channels share one card, divided by hairlines on its surface. -->
			<Card density="compact" elevation={1} class="text-neutral w-full">
				<ul class="flex flex-col">
					{#each supportChannels as item, index (item.title)}
						<li
							class="py-md first:pt-0 last:pb-0 {index > 0 ? 'border-neutral-muted border-t' : ''}"
						>
							{@render channel(item, index, true)}
						</li>
					{/each}
				</ul>
			</Card>
		{:else}
			<div class="gen-items w-full" data-cols={cols}>
				{#each supportChannels as item, index (item.title)}
					<Card {density} elevation={1} class="text-neutral h-full">
						{@render channel(item, index, false)}
					</Card>
				{/each}
			</div>
		{/if}
	</div>
{/snippet}

<SectionShell {tone} {density} label="Frequently asked questions">
	{#if layout === 'centered'}
		<div class="gen-grid">
			<div class="gen-col" style:--gen-span={8} style:--gen-start={3} style:--gen-row={1}>
				{@render header('center')}
			</div>
			<div class="gen-col" style:--gen-span={8} style:--gen-start={3} style:--gen-row={2}>
				<div class="gen-flow">
					{@render answers()}
					{#if support === 'bar'}{@render supportBar()}{/if}
				</div>
			</div>
			{#if support === 'channels'}
				<aside class="gen-col" aria-label="More ways to get help" style:--gen-row={3}>
					{@render channels(3)}
				</aside>
			{/if}
		</div>
	{:else if layout === 'split'}
		<div class="gen-grid">
			<div class="gen-col" style:--gen-span={5} style:--gen-row={1}>
				<div class="gen-flow @min-[48rem]/section:top-md @min-[48rem]/section:sticky">
					{@render header('start')}
					{#if support === 'card'}
						<div class="gen-mobile-hidden">{@render supportCard()}</div>
					{:else if support === 'channels'}
						<aside class="gen-mobile-hidden" aria-label="More ways to get help">
							{@render channels(1)}
						</aside>
					{/if}
				</div>
			</div>
			<div class="gen-col" style:--gen-span={7} style:--gen-start={6} style:--gen-row={1}>
				<div class="gen-flow">
					<div class="gap-lg flex flex-col">
						{#if params.search}{@render search(kit.size)}{/if}
						{@render answers()}
					</div>
					{#if support === 'bar'}
						{@render supportBar()}
					{:else if support === 'card'}
						<div class="gen-desktop-hidden">{@render supportCard()}</div>
					{:else if support === 'channels'}
						<div class="gen-desktop-hidden">{@render channels(1)}</div>
					{/if}
				</div>
			</div>
		</div>
	{:else if sidebar}
		<div class="gen-grid">
			<div class="gen-col" style:--gen-span={8} style:--gen-row={1}>
				{@render header('start')}
			</div>
			<div class="gen-col" style:--gen-span={navCols} style:--gen-row={2}>
				<div class="gap-xl @min-[48rem]/section:top-md flex flex-col @min-[48rem]/section:sticky">
					<div class="gen-mobile-hidden">{@render topicNav(true)}</div>
					<div class="gen-desktop-hidden">{@render topicNav(false)}</div>
					{#if support === 'card'}
						<div class="gen-mobile-hidden">{@render supportCard()}</div>
					{/if}
				</div>
			</div>
			<div
				class="gen-col"
				style:--gen-span={12 - navCols}
				style:--gen-start={navCols + 1}
				style:--gen-row={2}
			>
				<div class="gen-flow">
					<div class="gap-lg flex flex-col">
						{#if params.search}{@render search(kit.size)}{/if}
						{@render answers()}
					</div>
					{#if support === 'bar'}
						{@render supportBar()}
					{:else if support === 'card'}
						<div class="gen-desktop-hidden">{@render supportCard()}</div>
					{/if}
				</div>
			</div>
			{#if support === 'channels'}
				<aside class="gen-col" aria-label="More ways to get help" style:--gen-row={3}>
					{@render channels(3)}
				</aside>
			{/if}
		</div>
	{:else}
		<div class="gen-flow">
			{@render header(center ? 'center' : 'start')}
			<!-- The topics control the answers under them, so they sit closer to the answers than to the
			     header. Tabs and search share one row from the start edge; centred, the search sits
			     under the pills. -->
			<div class="gap-layout-md flex flex-col">
				<div
					class="gap-md flex flex-col {center
						? 'items-center'
						: '@min-[48rem]/section:flex-row @min-[48rem]/section:items-center @min-[48rem]/section:justify-between'}"
				>
					<div class="max-w-full min-w-0">{@render topicNav(false)}</div>
					{#if params.search}
						<div class="w-full {center ? 'max-w-md' : '@min-[48rem]/section:max-w-xs'}">
							{@render search(kit.size)}
						</div>
					{/if}
				</div>
				<div class="gen-grid">
					<div
						class="gen-col"
						style:--gen-span={center || support === 'card' ? 8 : 12}
						style:--gen-start={center ? 3 : 1}
						style:--gen-row={1}
					>
						<div class="gen-flow">
							{@render answers()}
							{#if support === 'bar'}{@render supportBar()}{/if}
						</div>
					</div>
					{#if support === 'card'}
						<div class="gen-col" style:--gen-span={4} style:--gen-start={9} style:--gen-row={1}>
							{@render supportCard()}
						</div>
					{:else if support === 'channels'}
						<aside class="gen-col" aria-label="More ways to get help" style:--gen-row={2}>
							{@render channels(3)}
						</aside>
					{/if}
				</div>
			</div>
		</div>
	{/if}
</SectionShell>
