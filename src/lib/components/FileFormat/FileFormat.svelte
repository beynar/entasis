<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { fileFormat: en.fileFormat, fileFormatUnknown: en.fileFormatUnknown };
</script>

<script lang="ts">
	// A sheet of paper with a folded corner that says what a file is: its colour and glyph tell
	// the kind, and its extension is printed on it once there is room to read it.
	import { describeFormat, getFileFormat } from './fileFormat.formats.js';
	import { FILE_FORMAT_GLYPHS } from './fileFormat.glyphs.js';
	import type { FileFormatProps } from './fileFormat.props.js';
	import { useFileFormatTheme } from './fileFormat.theme.js';

	let {
		file,
		name,
		format: formatProp,
		variant = 'solid',
		color,
		size = 'normal',
		icon,
		label,
		decorative = false,
		ref = $bindable(null),
		class: className,
		theme,
		...attachments
	}: FileFormatProps = $props();

	const t = $derived(useScopedI18n(I18N));
	const classes = $derived(useFileFormatTheme(theme));
	const info = $derived(
		formatProp
			? describeFormat(formatProp)
			: getFileFormat({ name: name ?? file?.name, type: file?.type })
	);
	const glyph = $derived(icon ?? FILE_FORMAT_GLYPHS[info.kind]);
	const text = $derived(info.format?.toUpperCase());
	// The page is 34 wide: each length has the size that fits, and past 6 letters nothing does.
	const textSize = $derived(text ? { 4: 9.2, 5: 7.6, 6: 6.4 }[text.length] : undefined);
	const printed = $derived(text !== undefined && text.length <= 6);
	const accessibleName = $derived(label ?? (text ? t.fileFormat(text) : t.fileFormatUnknown));
</script>

<span
	bind:this={ref}
	data-slot="file-format"
	data-kind={info.kind}
	data-format={info.format}
	role={decorative ? undefined : 'img'}
	aria-label={decorative ? undefined : accessibleName}
	aria-hidden={decorative ? 'true' : undefined}
	class={classes.root({ size, kind: color ? undefined : info.kind, color, className })}
	{...attachments}
>
	<svg viewBox="0 0 48 48" class="block size-full overflow-visible" aria-hidden="true">
		<path
			class={classes.page({ variant })}
			d="M12.5 2h15.4a5 5 0 0 1 3.54 1.46l8.1 8.1A5 5 0 0 1 41 15.1V40.5a5.5 5.5 0 0 1-5.5 5.5h-23A5.5 5.5 0 0 1 7 40.5v-33A5.5 5.5 0 0 1 12.5 2Z"
		/>
		<path
			class={classes.fold({ variant })}
			d="M28.5 2.05V10.5a4 4 0 0 0 4 4h8.46a5 5 0 0 0-1.42-2.94l-8.1-8.1A5 5 0 0 0 28.5 2.05Z"
		/>
		<g class={['glyph', printed && 'beside-text', classes.glyph({ variant })]}>
			{#if glyph}
				<svg width="16" height="16">{@render glyph({ size: 16 })}</svg>
			{:else}
				<path
					d="M1.5 3.5h8M1.5 8h13M1.5 12.5h10"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
				/>
			{/if}
		</g>
		{#if printed}
			<text
				class={['format', classes.format({ variant })]}
				x="24"
				y="39.5"
				text-anchor="middle"
				direction="ltr"
				font-size={textSize ?? 11.5}
			>
				{text}
			</text>
		{/if}
	</svg>
</span>

<style>
	/* In a small icon the glyph stands alone in the middle of the page. */
	.glyph {
		transform: translate(13.5px, 18.5px) scale(1.3125);
	}
	.format {
		display: none;
	}
	@container file-format (min-width: 2.25rem) {
		.glyph.beside-text {
			transform: translate(11px, 8.5px) scale(0.95);
		}
		.format {
			display: inline;
		}
	}
</style>
