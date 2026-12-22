<!--
	A comment card (Notion's), wired to edytor v9's headless `CommentsController`: either a draft
	composer (when `thread` is omitted) or an existing thread with Resolve / Re-open, Delete, and a
	reply composer while active. Enter posts, Shift+Enter inserts a newline, Escape cancels a draft.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { createAttachmentKey } from 'svelte/attachments';
	import type { CommentAuthor, CommentThread, CommentsController, Selection } from 'edytor/core';
	import Avatar from '../Avatar/Avatar.svelte';
	import Button from '../Button/Button.svelte';
	import TextArea from '../Form/TextArea/TextArea.svelte';
	import { checkIcon } from '../Icons/check.js';
	import { arrowCounterClockwiseIcon } from '../Icons/arrowCounterClockwise.js';
	import { trashIcon } from '../Icons/trash.js';
	import { avatarOf, dom } from './documentEditor.chrome.js';
	import { useDocumentEditorUi } from './documentEditor.context.js';
	import { commentTime } from './documentEditor.words.js';

	let {
		controller,
		thread,
		quote = '',
		active = false,
		readonly = false,
		author,
		selection,
		onCancel,
		onSubmit
	}: {
		controller: CommentsController;
		thread?: CommentThread;
		quote?: string;
		active?: boolean;
		readonly?: boolean;
		author?: CommentAuthor;
		selection?: Selection;
		onCancel?: () => void;
		onSubmit?: (thread: CommentThread) => void;
	} = $props();

	const ui = useDocumentEditorUi();
	const t = $derived(ui.t);
	const classes = $derived(ui.classes);
	const focusKey = createAttachmentKey();

	let body = $state('');
	let failed = $state(false);

	const post = () => {
		const trimmed = body.trim();
		if (!trimmed) return false;
		failed = false;
		if (thread) {
			const msg = controller.reply(thread.id, trimmed, author);
			if (!msg) {
				failed = true;
				return false;
			}
			body = '';
			return true;
		}
		const created = controller.addThread(trimmed, {
			...(author ? { author } : {}),
			...(selection ? { selection } : {})
		});
		if (!created) {
			failed = true;
			return false;
		}
		body = '';
		onSubmit?.(created);
		return true;
	};

	const keydown = (event: KeyboardEvent) => {
		if (event.isComposing) return;
		if (event.key === 'Escape' && !thread) {
			event.preventDefault();
			onCancel?.();
		} else if (event.key === 'Enter' && !event.shiftKey) {
			event.preventDefault();
			post();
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
				[focusKey]: thread
					? undefined
					: (node: HTMLElement) => void tick().then(() => node.focus({ preventScroll: true }))
			}}
		/>
		{#if !thread || body.trim()}
			<div class="gap-xs flex justify-end" data-edytor-comment-actions>
				{#if !thread && onCancel}
					<Button
						type="button"
						variant="ghost"
						size="small"
						tool={false}
						onclick={onCancel}
						{@attach dom({ 'data-edytor-comment-cancel': '' })}
					>
						{t.documentEditorCancel}
					</Button>
				{/if}
				<Button
					type="button"
					variant="solid"
					color="primary"
					size="small"
					tool={false}
					disabled={!body.trim()}
					onclick={post}
					{@attach dom({ 'data-edytor-comment-post': '', 'data-testid': 'comment-post' })}
				>
					{t.documentEditorComment}
				</Button>
			</div>
		{/if}
	</div>
{/snippet}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	class={classes.commentCard()}
	data-edytor-comment-card
	data-edytor-comment-new={thread ? undefined : ''}
	data-comment-card
	data-testid="comment-card"
	data-active={active ? '' : undefined}
	data-resolved={thread?.resolved ? '' : undefined}
	onclick={() => thread && controller.selectThread(thread.id)}
>
	{#if !thread}
		{#if quote}
			<blockquote class={classes.commentQuote()} data-edytor-comment-quote>
				{quote}
			</blockquote>
		{/if}
		{@render composer()}
		{#if failed}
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
			{#if !readonly}
				{#if thread.resolved}
					<Button
						type="button"
						variant="ghost"
						size="small"
						tool={false}
						onclick={(e) => {
							e.stopPropagation();
							controller.resolve(thread.id, false);
						}}
						{@attach dom({ 'data-edytor-comment-reopen': '', 'data-testid': 'comment-reopen' })}
					>
						{@render arrowCounterClockwiseIcon({ size: '0.875rem' })}
						{t.documentEditorReopen}
					</Button>
				{:else}
					<Button
						type="button"
						variant="ghost"
						size="small"
						squared
						tool={false}
						label={t.documentEditorResolve}
						onclick={(e) => {
							e.stopPropagation();
							controller.resolve(thread.id, true);
						}}
						{@attach dom({
							'data-edytor-comment-resolve': '',
							'data-testid': 'comment-resolve',
							title: t.documentEditorResolve
						})}
					>
						{@render checkIcon({ size: '1rem' })}
					</Button>
				{/if}
				<Button
					type="button"
					variant="ghost"
					size="small"
					squared
					tool={false}
					label={t.documentEditorDelete}
					onclick={(e) => {
						e.stopPropagation();
						controller.removeThread(thread.id);
					}}
					{@attach dom({ 'data-edytor-comment-delete': '', title: t.documentEditorDelete })}
				>
					{@render trashIcon({ size: '0.875rem' })}
				</Button>
			{/if}
		</div>
		<ol class="gap-sm flex flex-col" data-edytor-comment-list>
			{#each thread.comments as comment (comment.id)}
				{@const resolvedAuthor = controller.authorOf(comment.author)}
				{@const person = ui.person(resolvedAuthor.id)}
				{@const name =
					person?.label ||
					(resolvedAuthor.name && resolvedAuthor.name !== resolvedAuthor.id
						? resolvedAuthor.name
						: '') ||
					resolvedAuthor.name ||
					t.documentEditorYou}
				{@const avatar = avatarOf(person?.avatar)}
				<li class="gap-micro flex flex-col" data-edytor-comment={comment.id}>
					<div class={classes.commentMeta()} data-edytor-comment-meta>
						<span class="inline-flex shrink-0" aria-hidden="true">
							<Avatar size="small" src={avatar} {name} alt="" class="size-5 shrink-0" />
						</span>
						<span class="truncate font-medium" data-edytor-comment-author>{name}</span>
						<time
							class="text-neutral/70 shrink-0 text-xs"
							data-edytor-comment-time
							datetime={Number.isFinite(comment.createdAt)
								? new Date(comment.createdAt).toISOString()
								: undefined}
						>
							{commentTime(t, comment.createdAt)}
						</time>
					</div>
					<p class={classes.commentBody()} data-edytor-comment-body>{comment.body}</p>
				</li>
			{/each}
		</ol>
		{#if active && !readonly && !thread.resolved}
			{@render composer()}
		{/if}
	{/if}
</div>
