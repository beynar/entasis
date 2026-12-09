<script lang="ts" module>
	export type CollageKind =
		| 'stat'
		| 'task'
		| 'decision'
		| 'milestones'
		| 'digest'
		| 'photo-0'
		| 'photo-1'
		| 'photo-2'
		| 'photo-3';
</script>

<script lang="ts">
	import { Avatar, AvatarGroup } from 'entasis/avatar';
	import { Card } from 'entasis/card';
	import { Chip } from 'entasis/chip';
	import { Progress } from 'entasis/progress';
	import { Sparkline } from 'entasis/sparkline';
	import { bellIcon } from 'entasis/icons/bell';
	import { checkCircleIcon } from 'entasis/icons/checkCircle';
	import { circleIcon } from 'entasis/icons/circle';
	import { photoOf, type PhotoSubject } from '../content.js';
	import { useSectionKit } from '../sectionKit.js';
	import { altOf, facesOf } from './copy.js';

	/**
	 * One loose card of the collage hero: a moment from the product built from Entasis components,
	 * or a photograph with a caption. Every card fills the width its slot gives it, so the
	 * arrangement alone decides the size and the angle.
	 */
	// `fill` gives product cards the photographs' 4:5 frame, so a fan of mixed cards keeps one
	// silhouette; the card's content spreads to its top and bottom edges.
	// `caption` puts a photograph's label in the corner its neighbours leave uncovered.
	let {
		kind,
		fill = false,
		caption = 'bottom-start'
	}: {
		kind: CollageKind;
		fill?: boolean;
		caption?: 'bottom-start' | 'bottom-end' | 'top-start';
	} = $props();
	const captionPlace = {
		'bottom-start': 'start-3 bottom-3',
		'bottom-end': 'end-3 bottom-3',
		'top-start': 'start-3 top-3'
	};
	const kit = useSectionKit();
	const series = [14, 18, 16, 23, 21, 27, 31, 29, 36, 41];
	// The collage's prints: people at work and the places teams go to think, each with a caption.
	const prints: Array<{ subject: PhotoSubject; index: number; caption: string }> = [
		{ subject: 'workplace', index: 0, caption: 'Planning day · Kestrel' },
		{ subject: 'landscape', index: 1, caption: 'Offsite · Lumen' },
		{ subject: 'workplace', index: 2, caption: 'Design review' },
		{ subject: 'landscape', index: 0, caption: 'Launch night · Halcyon' }
	];
	const accent = $derived(kit.accent === 'neutral' ? 'neutral' : 'primary');
</script>

{#if kind.startsWith('photo')}
	{@const print = prints[Number(kind.slice(6)) % prints.length]}
	<figure class="raised-3 relative aspect-4/5 overflow-hidden rounded-lg">
		<img
			src={photoOf(print.subject, print.index)}
			alt={altOf(print.subject, print.index)}
			loading="lazy"
			class="size-full object-cover"
		/>
		<figcaption
			class="bg-surface/85 text-neutral px-sm py-xs absolute max-w-[calc(100%-1.5rem)] truncate rounded-md text-xs font-medium backdrop-blur-sm {captionPlace[
				caption
			]}"
		>
			{print.caption}
		</figcaption>
	</figure>
{:else}
	<Card
		elevation={3}
		density="compact"
		class="w-full {fill ? 'aspect-4/5' : ''}"
		theme={fill
			? { content: { base: 'flex flex-1 flex-col *:flex-1 *:justify-between' } }
			: undefined}
	>
		{#if kind === 'stat'}
			<!-- Figures on top; the chart takes whatever height the frame leaves. -->
			<div class="gap-sm flex flex-col">
				<div class="gap-sm flex flex-col">
					<div class="flex items-center justify-between">
						<span class="text-neutral/70 text-xs">Planning cycle</span>
						<Chip size="small" variant="soft" color="success">+12%</Chip>
					</div>
					<span class="text-3xl leading-none font-semibold tracking-tight tabular-nums">2.4×</span>
					<span class="text-neutral/70 text-xs">faster than last year</span>
				</div>
				<div class="flex min-h-10 flex-1 items-end">
					<Sparkline
						data={series}
						variant="area"
						color={accent}
						class="w-full {fill ? 'h-full max-h-32 min-h-10' : 'h-10'}"
						label="Planning speed over ten weeks"
					/>
				</div>
			</div>
		{:else if kind === 'task'}
			<div class="gap-sm flex flex-col">
				<div class="flex items-center justify-between">
					<Chip size="small" variant="soft" color="warning">In review</Chip>
					<span class="text-neutral/70 text-xs">Due Fri</span>
				</div>
				<span class="text-sm font-medium">Ship onboarding v2</span>
				<Progress value={72} size="small" color={accent} />
				<div class="flex items-center justify-between">
					<AvatarGroup
						size={kit.stack(-1)}
						items={facesOf('Nora Ellis', 'Theo Park', 'Ravi Shah')}
					/>
					<span class="text-neutral/70 text-xs">72%</span>
				</div>
			</div>
		{:else if kind === 'decision'}
			<div class="gap-sm flex flex-col">
				<div class="gap-sm flex items-center">
					<Avatar name="Maya Chen" size="small" />
					<span class="min-w-0 flex-1 truncate text-xs font-medium">Maya Chen</span>
					<span class="text-neutral/70 text-xs">2m</span>
				</div>
				<p class="text-sm leading-snug text-pretty">
					Move the launch to Oct 14 so the docs land first.
				</p>
				<div class="gap-sm flex items-center">
					<Chip size="small" variant="soft" color="success">Decided</Chip>
					<span class="text-neutral/70 text-xs">Linked to 4 tasks</span>
				</div>
			</div>
		{:else if kind === 'milestones'}
			<div class="gap-sm flex flex-col">
				<span class="text-xs font-medium">Q3 milestones</span>
				{#each [{ label: 'Research', date: 'Jul 12', done: true }, { label: 'Beta', date: 'Aug 30', done: true }, { label: 'Launch', date: 'Oct 14', done: false }] as step (step.label)}
					<div class="gap-sm flex items-center text-xs">
						<span class={step.done ? 'text-success-readable' : 'text-neutral/40'}>
							{@render (step.done ? checkCircleIcon : circleIcon)()}
						</span>
						<span class="flex-1 {step.done ? 'text-neutral/70 line-through' : 'font-medium'}">
							{step.label}
						</span>
						<span class="text-neutral/70 tabular-nums">{step.date}</span>
					</div>
				{/each}
			</div>
		{:else}
			<div class="gap-sm flex flex-col">
				<span class="gap-xs flex items-center text-xs font-medium">
					<span class="text-primary-readable">{@render bellIcon()}</span>Today’s digest
				</span>
				<div class="gap-sm flex flex-col">
					{#each ['Theo moved Beta to Aug 30', 'Nora approved the pricing copy', '2 tasks shipped'] as line (line)}
						<p class="text-neutral/70 border-neutral-muted ps-sm border-s text-xs">{line}</p>
					{/each}
				</div>
			</div>
		{/if}
	</Card>
{/if}
