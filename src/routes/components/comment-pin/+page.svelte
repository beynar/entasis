<script lang="ts">
	import DocPage from '../../DocPage.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import { colors, sizes } from '$lib/utils/tokens.js';
	import { tick } from 'svelte';
	import { CommentPin, type CommentPinItem } from 'entasis/comment-pin';
	import { Avatar } from 'entasis/avatar';
	import { Button } from 'entasis/button';
	import { TextArea } from 'entasis/text-area';
	import { Stack } from 'entasis/stack';
	import { checkIcon } from 'entasis/icons/check';
	import { plusIcon } from 'entasis/icons/plus';
	import { paperPlaneTiltIcon } from 'entasis/icons/paperPlaneTilt';

	const controls = createComponentControls([
		{
			name: 'presentation',
			label: 'Presentation',
			type: 'segmented',
			value: 'popover',
			options: ['popover', 'dialog']
		},
		{
			name: 'position',
			type: 'segmented',
			label: 'Position',
			value: 'right',
			options: ['top', 'right', 'bottom', 'left'],
			visible: (v) => v.presentation === 'popover'
		},
		{
			name: 'arrow',
			type: 'segmented',
			label: 'Arrow',
			value: 'tail',
			options: ['tail', 'rounded', 'triangle'],
			visible: (v) => v.presentation === 'popover'
		},
		{ name: 'draggable', type: 'switch', label: 'Draggable', value: true },
		{ name: 'size', type: 'segmented', label: 'Size', value: 'normal', options: sizes },
		{ name: 'color', type: 'segmented', label: 'Color', value: 'primary', options: colors }
	]);
	type Discussion = CommentPinItem & {
		messages: { author: string; text: string }[];
		draft: string;
	};
	let open = $state(false);
	let pins: { openPin: (id: string) => void };
	let items = $state<Discussion[]>([
		{
			id: 'sky',
			label: 'Sunset',
			x: 64,
			y: 25,
			author: { name: 'Mina Park' },
			messages: [{ author: 'Mina Park', text: 'Could we warm up the sky a little?' }],
			draft: '',
			unread: 1
		},
		{
			id: 'sail',
			label: 'Sailboat',
			x: 39,
			y: 57,
			author: { name: 'Ari Green' },
			messages: [
				{ author: 'Ari Green', text: 'Let’s keep the sail clear of the type.' },
				{ author: 'You', text: 'Moved the title above the horizon.' }
			],
			draft: '',
			resolved: true
		},
		{
			id: 'house',
			label: 'Villa',
			x: 79,
			y: 60,
			author: { name: 'Rob Martin' },
			messages: [{ author: 'Rob Martin', text: 'The shutters work well with this roof color.' }],
			draft: ''
		}
	]);
	const unresolved = $derived(items.filter((item) => !item.resolved).length);
	let counter = 3;
	async function place(event?: MouseEvent) {
		const bounds = (event?.currentTarget as HTMLButtonElement | undefined)?.getBoundingClientRect();
		const pointer = bounds && event?.detail ? event : undefined;
		const id = String(++counter);
		items.push({
			id,
			label: 'Comment ' + id,
			author: { name: 'You' },
			x: pointer && bounds ? ((pointer.clientX - bounds.left) / bounds.width) * 100 : 50,
			y: pointer && bounds ? ((pointer.clientY - bounds.top) / bounds.height) * 100 : 50,
			messages: [],
			draft: ''
		});
		await tick();
		pins.openPin(id);
	}
	function reply(item: Discussion) {
		if (!item.draft?.trim()) return;
		item.messages.push({ author: 'You', text: item.draft.trim() });
		item.draft = '';
		item.resolved = false;
	}
	let nearby = $state<CommentPinItem[]>([
		{ id: 'one', label: 'Roof color', x: 70, y: 44, unread: 1 },
		{ id: 'two', label: 'Shutters', x: 73, y: 49 },
		{ id: 'three', label: 'Mast height', x: 40, y: 48, resolved: true }
	]);
</script>

<DocPage
	title="CommentPin"
	component="CommentPin"
	subtitle="Attach a discussion to an exact point on a shared surface."
	features={[
		'Relative coordinates',
		{ label: 'Drag and arrow-key repositioning', test: 'a11y:comment-pin.reposition' },
		'Popover or dialog',
		'Unread and resolved states',
		'Marker grouping'
	]}
>
	<ComponentCard
		{controls}
		description="Open a marker to reply or resolve the discussion, drag a marker (or nudge it with arrow keys) to reposition it, or click the artwork to add a new thread."
		code={`<div class="relative">
  <img src="/examples/riviera.svg" alt="Riviera" />
  <CommentPin
    {items}
    draggable={${controls.value.draggable}}
    onMove={({ item, x, y }) => { item.x = x; item.y = y; }}
    presentation="${controls.value.presentation}"
    position="${controls.value.position}"
    arrow="${controls.value.arrow}"
    size="${controls.value.size}"
    color="${controls.value.color}"
  >
    {#snippet children({ item, close })}
      <strong>{item.label}</strong>
      <Button onclick={close}>Close</Button>
    {/snippet}
  </CommentPin>
</div>`}
	>
		<Stack class="w-full max-w-2xl min-w-0" gap="md">
			<div class="gap-md flex flex-wrap items-center justify-between">
				<h3 class="font-semibold">
					Riviera <span class="text-neutral/65 ms-sm text-xs font-normal" aria-live="polite">
						{unresolved} open
					</span>
				</h3>
				<Button size="small" variant="outline" prefix={plusIcon} onclick={() => place()}>
					Add at center
				</Button>
			</div>
			<div class="relative">
				<button
					type="button"
					class="focus-visible:ring-focus block w-full cursor-crosshair rounded-md focus-visible:ring-2"
					aria-label="Add a comment on the illustration"
					inert={open}
					onclick={place}
				>
					<img
						src="/examples/riviera.svg"
						alt="Sunset over a sailboat and a coastal villa"
						width="1440"
						height="960"
						draggable="false"
						class="h-auto w-full rounded-md"
					/>
				</button>
				<CommentPin
					{items}
					bind:this={pins}
					bind:open
					draggable={controls.value.draggable}
					onMove={({ item, x, y }) => {
						item.x = x;
						item.y = y;
					}}
					onOpenChange={(next, { trigger }) => {
						if (!next) return;
						const current = items.find((row) => row.id === trigger?.dataset.pinId);
						if (current) current.unread = 0;
					}}
					onAfterClose={() => {
						items = items.filter((row) => row.messages.length > 0 || row.draft.trim());
					}}
					presentation={controls.value.presentation}
					position={controls.value.position}
					arrow={controls.value.arrow}
					size={controls.value.size}
					color={controls.value.color}
				>
					{#snippet children({ item, close })}
						<Stack gap="md" class="min-w-0">
							{#if controls.value.presentation === 'popover'}<h3 class="truncate font-semibold">
									{item.label}
								</h3>{/if}
							<div class="gap-md flex flex-col">
								{#each item.messages as message (message)}
									<div class="gap-sm flex items-start">
										<Avatar name={message.author} size="small" alt="" />
										<div class="min-w-0 text-sm">
											<div class="font-medium">{message.author}</div>
											<p class="text-neutral/75 break-words whitespace-pre-wrap">{message.text}</p>
										</div>
									</div>
								{/each}
							</div>
							<TextArea
								rows={2}
								placeholder={item.messages.length ? 'Write a reply…' : 'Leave a comment…'}
								textareaAttrs={{ 'aria-label': 'Comment' }}
								bind:value={item.draft}
								onPressEnter={() => reply(item)}
							/>
							<div class="gap-sm flex flex-wrap items-center justify-between">
								{#if item.messages.length}
									<Button
										size="small"
										variant="ghost"
										prefix={checkIcon}
										onclick={() => {
											item.resolved = !item.resolved;
											close();
										}}
									>
										{item.resolved ? 'Reopen' : 'Resolve'}
									</Button>
								{:else}
									<Button
										size="small"
										variant="ghost"
										onclick={() => {
											item.draft = '';
											close();
										}}
									>
										Cancel
									</Button>
								{/if}
								<Button
									size="small"
									color={controls.value.color}
									prefix={paperPlaneTiltIcon}
									disabled={!item.draft?.trim()}
									onclick={() => reply(item)}
								>
									{item.messages.length ? 'Reply' : 'Post'}
								</Button>
							</div>
						</Stack>
					{/snippet}
				</CommentPin>
			</div>
		</Stack>
	</ComponentCard>
	{#snippet examples()}
		<ComponentCard
			title="Nearby comments"
			description="The two notes on the villa share a marker. Open the marker and choose a thread. The sailboat has its own resolved note."
			code={`<div class="relative">
  <img src="/examples/riviera.svg" alt="Riviera" />
  <CommentPin items={nearby} clusterRadius={40}>
    {#snippet children({ item })}<strong>{item.label}</strong>{/snippet}
  </CommentPin>
</div>`}
		>
			<div class="relative w-full max-w-lg">
				<img
					src="/examples/riviera.svg"
					width="1440"
					height="960"
					alt="Riviera"
					class="h-auto w-full rounded-md"
				/>
				<CommentPin
					items={nearby}
					clusterRadius={40}
					color="info"
					onMove={({ item, x, y }) => {
						item.x = x;
						item.y = y;
					}}
				>
					{#snippet children({ item })}
						<div class="p-sm gap-xs flex flex-col text-sm">
							<strong>{item.label}</strong>
							<p>
								{item.id === 'one'
									? 'Keep this color for the next print.'
									: item.id === 'two'
										? 'Use the same blue as the water.'
										: 'The new height looks good.'}
							</p>
						</div>
					{/snippet}
				</CommentPin>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
