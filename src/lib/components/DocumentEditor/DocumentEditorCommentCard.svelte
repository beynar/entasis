<!--
	A comment card (Notion's), for `createCommentsPlugin({ card })`: the comment being written (its
	quote, a field, Cancel and Comment), or a thread (its quote, Resolve or Re-open, its comments,
	a reply field while it is the active one). Enter posts, Shift+Enter is a new line, Escape gives
	up a draft.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { createAttachmentKey } from 'svelte/attachments';
	import type { CommentCardPayload } from 'edytor';
	import Avatar from '../Avatar/Avatar.svelte';
	import Button from '../Button/Button.svelte';
	import TextArea from '../Form/TextArea/TextArea.svelte';
	import { checkIcon } from '../Icons/check.js';
	import { arrowCounterClockwiseIcon } from '../Icons/arrowCounterClockwise.js';
	import { trashIcon } from '../Icons/trash.js';
	import { avatarOf, dom } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { commentTime } from './documentEditor.words.js';

	let { card }: { card: CommentCardPayload } = $props();
	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const thread = $derived(card.thread);
	const comments = $derived(card.comments);
	const focusKey = createAttachmentKey();

	/** A user's name: theirs, else the current user is You and another their id. */
	const nameOf = (id: string) =>
		id === comments.user.id && !comments.user.name
			? t.documentEditorYou
			: (comments.userOf(id).name ?? id);

	/** The composer's text: it empties once posted. */
	let body = $state('');

	/** Posts the composer's text: the draft's as a new thread, else a reply. */
	const post = async () => {
		const text = body;
		if (!text.trim()) return false;
		const posted = await (thread ? comments.reply(thread.id, text) : comments.submit(text));
		if (posted) body = '';
		return posted;
	};

	const keydown = (event: KeyboardEvent) => {
		if (event.isComposing) return;
		if (event.key === 'Escape' && !thread) {
			event.preventDefault();
			comments.cancel();
		} else if (event.key === 'Enter' && !event.shiftKey) {
			event.preventDefault();
			void post();
		}
	};
</script>

{#snippet composer()}
	{@const label = thread ? t.documentEditorReply : t.documentEditorCommentPlaceholder}
	<div class="gap-xs flex flex-col" data-edytor-comment-composer>
		<TextArea
			size="small"
			rows={1}
			placeholder={label}
			value={body}
			onValueChange={(value) => (body = value ?? '')}
			textareaAttrs={{
				'aria-label': label,
				'data-edytor-comment-field': thread ? undefined : '',
				'data-edytor-comment-reply': thread ? '' : undefined,
				'data-testid': thread ? 'comment-reply' : 'comment-field',
				onkeydown: keydown,
				// The draft's field takes the focus as it mounts.
				[focusKey]: thread
					? undefined
					: (node: HTMLElement) => void tick().then(() => node.focus({ preventScroll: true }))
			}}
		/>
		{#if !thread || body.trim()}
			<div class="gap-xs flex justify-end" data-edytor-comment-actions>
				{#if !thread}
					<Button
						variant="ghost"
						size="small"
						tool={false}
						onclick={comments.cancel}
						{@attach dom({ 'data-edytor-comment-cancel': '' })}>{t.documentEditorCancel}</Button
					>
				{/if}
				<Button
					variant="solid"
					color="primary"
					size="small"
					tool={false}
					disabled={!body.trim()}
					onclick={post}
					{@attach dom({ 'data-edytor-comment-post': '', 'data-testid': 'comment-post' })}
					>{t.documentEditorComment}</Button
				>
			</div>
		{/if}
	</div>
{/snippet}

<div
	class={classes.commentCard()}
	data-comment-card
	data-testid="comment-card"
	data-resolved={thread?.resolved ? '' : undefined}
>
	{#if !thread}
		{#if comments.draft?.quote}
			<blockquote class={classes.commentQuote()} data-edytor-comment-quote>
				{comments.draft.quote}
			</blockquote>
		{/if}
		{@render composer()}
		{#if comments.error}
			<p class={classes.error()} data-edytor-comment-error role="alert">
				{t.documentEditorCommentFailed}
			</p>
		{/if}
	{:else}
		<div class="gap-xs flex items-start" data-edytor-comment-head>
			{#if thread.quote}
				<blockquote class={classes.commentQuote()} data-edytor-comment-quote>
					{thread.quote}
				</blockquote>
			{:else}
				<span class="flex-1"></span>
			{/if}
			{#if comments.canComment}
				{#if thread.resolved}
					<Button
						variant="ghost"
						size="small"
						tool={false}
						onclick={() => comments.reopen(thread.id)}
						{@attach dom({ 'data-edytor-comment-reopen': '', 'data-testid': 'comment-reopen' })}
					>
						{@render arrowCounterClockwiseIcon({ size: '0.875rem' })}
						{t.documentEditorReopen}
					</Button>
				{:else}
					<Button
						variant="ghost"
						size="small"
						squared
						tool={false}
						label={t.documentEditorResolve}
						onclick={() => comments.resolve(thread.id)}
						{@attach dom({
							'data-edytor-comment-resolve': '',
							'data-testid': 'comment-resolve',
							title: t.documentEditorResolve
						})}
					>
						{@render checkIcon({ size: '1rem' })}
					</Button>
				{/if}
			{/if}
		</div>
		{#if thread.resolved}
			<p class="text-neutral/70 text-xs" data-edytor-comment-resolved>
				{t.documentEditorResolvedBy(nameOf(thread.resolved.by))}
			</p>
		{/if}
		<ol class="gap-sm flex flex-col" data-edytor-comment-list>
			{#each thread.comments as comment (comment.id)}
				{@const author = comments.userOf(comment.author)}
				{@const name = nameOf(comment.author)}
				<li class="gap-micro flex flex-col" data-edytor-comment={comment.id}>
					<div class={classes.commentMeta()} data-edytor-comment-meta>
						<span class="inline-flex shrink-0" aria-hidden="true">
							<Avatar
								size="small"
								src={avatarOf(author.avatar)}
								{name}
								alt=""
								class="size-5 shrink-0"
							/>
						</span>
						<span class="truncate font-medium" data-edytor-comment-author>{name}</span>
						<time
							class="text-neutral/70 shrink-0 text-xs"
							data-edytor-comment-time
							datetime={Number.isFinite(comment.createdAt)
								? new Date(comment.createdAt).toISOString()
								: undefined}>{commentTime(t, comment.createdAt)}</time
						>
						{#if comments.mayDelete(thread, comment)}
							<Button
								variant="ghost"
								size="small"
								squared
								tool={false}
								class="ms-auto"
								label={t.documentEditorDelete}
								onclick={() =>
									comments.remove(
										thread.id,
										comment.id === thread.comments[0]?.id ? undefined : comment.id
									)}
								{@attach dom({ 'data-edytor-comment-delete': '', title: t.documentEditorDelete })}
							>
								{@render trashIcon({ size: '0.875rem' })}
							</Button>
						{/if}
					</div>
					<p class={classes.commentBody()} data-edytor-comment-body>{comment.body}</p>
				</li>
			{/each}
		</ol>
		{#if card.active && comments.canComment && !thread.resolved}
			{@render composer()}
		{/if}
	{/if}
</div>
