<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = {
		formEditorFailed: en.formEditorFailed,
		documentEditorRetry: en.documentEditorRetry
	};
</script>

<script lang="ts" generics="Editor, Type extends FieldType">
	// Where an editor of the form shows: what the server drew of it, or its place, until the page has
	// fetched it. The field around it is complete all along.
	import { BROWSER } from 'esm-env';
	import type { Snippet } from 'svelte';
	import type { LazyModule } from '$lib/utils/lazyModule.svelte.js';
	import Button from '../../Button/Button.svelte';
	import type { FieldType } from '../Field/field.js';
	import type { FieldState } from '../Field/field.state.svelte.js';

	let {
		field,
		source,
		children,
		placeholder
	}: {
		field: FieldState<Type>;
		source: LazyModule<Editor>;
		children: Snippet<[Editor]>;
		/** As tall as the editor will be. */
		placeholder: Snippet;
	} = $props();

	const t = $derived(useScopedI18n(I18N));
	const uid = $props.id();
	let failed = $state(false);

	const load = () => {
		failed = false;
		source.load().catch(() => (failed = true));
	};

	// Hydration finds no editor where the server drew one, and removes it: a copy takes its place.
	let drawn: Node[] = [];
	if (BROWSER && !source.current) {
		const server = document.querySelector(`[data-form-editor="${uid}"]`);
		if (server) drawn = Array.from(server.childNodes, (node) => node.cloneNode(true));
		load();
	}

	// Its place takes the focus meant for it, in a dialog that has just opened say, and hands it over
	// once the editor is set up.
	let claimed = false;
	$effect(() => {
		if (!source.current || !claimed) return;
		const frame = requestAnimationFrame(() => {
			if (document.activeElement === document.body) field.focusControl();
		});
		return () => cancelAnimationFrame(frame);
	});
</script>

<div
	data-form-editor={uid}
	class="contents"
	aria-busy={source.current || failed ? undefined : true}
>
	{#if source.current}
		{@render children(source.current)}
	{:else if drawn.length > 0}
		<div inert class="contents" {@attach (node) => node.append(...drawn)}></div>
	{:else}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div
			role="group"
			aria-labelledby={field.labelId}
			tabindex={field.disabled ? undefined : 0}
			onfocusin={() => (claimed = true)}
			onfocusout={() => {
				// Some browsers say so of an element that is taken away, too.
				if (!source.current) claimed = false;
			}}
			class="focus-visible:ring-focus/50 w-full min-w-0 rounded-md outline-none focus-visible:ring-2"
		>
			{@render placeholder()}
		</div>
	{/if}
</div>
{#if failed && !source.current}
	<div role="alert" class="mt-xs gap-sm text-danger-readable flex flex-wrap items-center text-xs">
		{t.formEditorFailed}
		<Button
			size="small"
			variant="soft"
			color="neutral"
			tool={false}
			label={t.documentEditorRetry}
			onclick={load}
		/>
	</div>
{/if}
