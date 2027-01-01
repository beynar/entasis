<script lang="ts">
	// The editor of a `rich-text` input, fetched after the form, and its frame in the meantime.
	import type { RichTextInputEditorProps } from '../../RichTextInput/RichTextInputEditor.svelte';
	import { useRichTextInputTheme } from '../../RichTextInput/richTextInput.theme.js';
	import FormEditor from './FormEditor.svelte';
	import { richTextEditor } from './form.editors.js';

	const TOOLBAR_HEIGHT = { small: 'h-control-sm', normal: 'h-control-md', large: 'h-control-lg' };

	let { ref = $bindable(null), api = $bindable(), ...props }: RichTextInputEditorProps = $props();

	const classes = $derived(useRichTextInputTheme(props.theme));
	const size = $derived(props.size ?? 'normal');
	const standalone = $derived(props.standalone ?? false);
	const disabled = $derived(props.field.disabled);
	const hasToolbar = $derived(
		(props.toolbar === 'fixed' || props.toolbar === 'both') &&
			props.formats?.length !== 0 &&
			!props.field.readOnly
	);
	const maxHeight = $derived(
		typeof props.maxHeight === 'number' ? `${props.maxHeight}px` : props.maxHeight || undefined
	);
	const text = $derived(props.field.value?.trim() ?? '');

	// Every line is a block of the editor, a blank one too, and the theme spaces lists by this type.
	const typeOf = (line: string) =>
		/^\s*[-*+] /.test(line) ? 'bullet' : /^\s*\d+[.)] /.test(line) ? 'ordered' : undefined;
</script>

<FormEditor field={props.field} source={richTextEditor}>
	{#snippet children(Editor)}
		<Editor bind:ref bind:api {...props} />
	{/snippet}
	{#snippet placeholder()}
		<div class={classes.root({ size, disabled })}>
			{#if hasToolbar}
				<div class={classes.fixedToolbar({ size, standalone, class: props.toolbarClass })}>
					<span class={TOOLBAR_HEIGHT[size]}></span>
				</div>
			{/if}
			<div class={classes.viewport({ size })} style:--rich-text-input-max-height={maxHeight}>
				<div
					class={classes.scrollArea({
						size,
						disabled,
						standalone,
						height: maxHeight ? 'custom' : 'uncapped'
					})}
				>
					<div class={classes.editorShell({ size })}>
						<!-- Its Markdown is not for reading: it takes the room the text will. -->
						<div class="invisible {classes.editor({ size, disabled })}">
							{#each text.split('\n') as line, index (index)}
								{@const type = typeOf(line)}
								<div data-edytor-type={type}>
									<svelte:element this={type ? 'div' : 'p'}>
										{line.trim() || '\u00a0'}
									</svelte:element>
								</div>
							{/each}
						</div>
						{#if !text}
							<div class={classes.placeholder({ size })}>{props.placeholder}</div>
						{/if}
					</div>
				</div>
			</div>
		</div>
	{/snippet}
</FormEditor>
