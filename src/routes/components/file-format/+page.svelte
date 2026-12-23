<script lang="ts">
	import { FileFormat } from '$lib/components/FileFormat/index.js';
	import type { FileFormatVariant } from '$lib/components/FileFormat/index.js';
	import Button from '$lib/components/Button/Button.svelte';
	import Chip from '$lib/components/Chip/Chip.svelte';
	import { cubeIconFill } from '$lib/components/Icons/cube.js';
	import { downloadSimpleIcon } from '$lib/components/Icons/downloadSimple.js';
	import type { Colors, Sizes } from '$lib/types/theme.js';
	import ComponentCard from '../../ComponentCard.svelte';
	import DocPage from '../../DocPage.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';

	const variants: FileFormatVariant[] = ['solid', 'soft', 'outline'];
	const colors: Colors[] = [
		'neutral',
		'primary',
		'secondary',
		'info',
		'success',
		'warning',
		'danger'
	];

	const controls = createComponentControls([
		{
			name: 'variant',
			type: 'segmented',
			label: 'Variant',
			value: 'solid',
			options: variants
		},
		{
			name: 'size',
			type: 'segmented',
			label: 'Size',
			value: 'normal',
			options: ['small', 'normal', 'large']
		},
		{
			name: 'color',
			type: 'segmented',
			label: 'Color',
			value: 'format',
			options: ['format', ...colors]
		}
	]);

	const usageColor = $derived(
		controls.value.color === 'format' ? undefined : (controls.value.color as Colors)
	);
	// Only what differs from the defaults is written in the Usage code.
	const usageProps = $derived(
		[
			controls.value.variant !== 'solid' && ` variant="${controls.value.variant}"`,
			controls.value.size !== 'normal' && ` size="${controls.value.size}"`,
			usageColor && ` color="${usageColor}"`
		]
			.filter(Boolean)
			.join('')
	);

	const usageNames = ['report.pdf', 'contract.docx', 'budget.xlsx', 'photo.png', 'backup.zip'];

	const kinds = [
		{ kind: 'pdf', name: 'report.pdf' },
		{ kind: 'document', name: 'contract.docx' },
		{ kind: 'text', name: 'notes.md' },
		{ kind: 'spreadsheet', name: 'budget.xlsx' },
		{ kind: 'presentation', name: 'pitch.pptx' },
		{ kind: 'image', name: 'photo.png' },
		{ kind: 'video', name: 'demo.mp4' },
		{ kind: 'audio', name: 'call.mp3' },
		{ kind: 'archive', name: 'backup.zip' },
		{ kind: 'code', name: 'page.html' },
		{ kind: 'data', name: 'orders.sql' },
		{ kind: 'design', name: 'home.fig' },
		{ kind: 'font', name: 'inter.woff2' },
		{ kind: 'model', name: 'chair.glb' },
		{ kind: 'book', name: 'guide.epub' },
		{ kind: 'message', name: 'reply.eml' },
		{ kind: 'app', name: 'setup.dmg' },
		{ kind: 'other', name: 'dump.xyz' }
	];

	const attachments = [
		{ name: 'Annual report 2026.pdf', detail: '2.4 MB · yesterday', status: 'Signed' },
		{ name: 'Budget.xlsx', detail: '184 KB · Monday', status: 'Draft' },
		{ name: 'Brand film.mp4', detail: '96 MB · 12 December', status: null },
		{ name: 'Sources.zip', detail: '11 MB · 3 December', status: null }
	];
</script>

<DocPage
	title="FileFormat"
	subtitle="A page with a folded corner that says what a file is, by its colour, its glyph and its extension."
	component="FileFormat"
	features={[
		'Reads the format from a file, a name or a MIME type',
		'Eighteen kinds of files, each with its colour and glyph',
		'Solid, soft and outlined',
		'Prints the extension once there is room to read it',
		'Named in the language of the page',
		'One SVG, rendered whole on the server'
	]}
>
	<ComponentCard
		{controls}
		description="Pass a file, or only its name."
		class="mx-auto max-w-3xl"
		code={usageNames.map((name) => `<FileFormat name="${name}"${usageProps} />`).join('\n')}
	>
		<div class="gap-lg flex min-h-32 w-full flex-wrap items-center justify-center">
			{#each usageNames as name (name)}
				<FileFormat
					{name}
					variant={controls.value.variant as FileFormatVariant}
					size={controls.value.size as Sizes}
					color={usageColor}
				/>
			{/each}
		</div>
	</ComponentCard>

	{#snippet examples()}
		<ComponentCard
			title="Kinds"
			description="The extension decides the kind, and the kind its colour and glyph. A format that is not known gets a grey page with its extension on it."
			class="mx-auto max-w-4xl"
			code={kinds.map(({ name }) => `<FileFormat name="${name}" size="large" />`).join('\n')}
		>
			<ul class="gap-xl grid w-full grid-cols-3 p-0 sm:grid-cols-6">
				{#each kinds as { kind, name } (kind)}
					<li class="gap-sm flex flex-col items-center">
						<FileFormat {name} size="large" />
						<span class="text-neutral/70 text-xs">{kind}</span>
					</li>
				{/each}
			</ul>
		</ComponentCard>

		<ComponentCard
			title="Variants"
			description="Solid stands out, soft tints the page, and outline leaves a bare sheet with a border."
			class="mx-auto max-w-4xl"
			code={variants.map((variant) => `<FileFormat {name} variant="${variant}" />`).join('\n')}
		>
			<div class="gap-lg grid w-full">
				{#each variants as variant (variant)}
					<div class="gap-md flex items-center justify-between">
						<span class="text-neutral/70 w-16 text-sm">{variant}</span>
						<div class="gap-md flex flex-1 flex-wrap">
							{#each kinds.slice(0, 9) as { name } (name)}
								<FileFormat {name} {variant} />
							{/each}
						</div>
					</div>
				{/each}
			</div>
		</ComponentCard>

		<ComponentCard
			title="In a list"
			description="Beside a file name the icon is decorative: the name already says what it is."
			class="mx-auto max-w-2xl"
			code={`{#each files as file (file.name)}
	<div class="gap-md flex items-center">
		<FileFormat name={file.name} decorative />
		<div class="min-w-0 flex-1">
			<div class="truncate text-sm font-medium">{file.name}</div>
			<div class="text-neutral/70 text-xs">{file.detail}</div>
		</div>
	</div>
{/each}`}
		>
			<div class="divide-neutral-muted w-full divide-y">
				{#each attachments as file (file.name)}
					<div class="gap-md py-md flex items-center">
						<FileFormat name={file.name} decorative />
						<div class="min-w-0 flex-1">
							<div class="truncate text-sm font-medium">{file.name}</div>
							<div class="text-neutral/70 text-xs">{file.detail}</div>
						</div>
						{#if file.status}
							<Chip
								size="small"
								variant="soft"
								color={file.status === 'Signed' ? 'success' : 'neutral'}
							>
								{file.status}
							</Chip>
						{/if}
						<Button variant="ghost" size="small" squared label="Download {file.name}">
							{@render downloadSimpleIcon({ size: 16 })}
						</Button>
					</div>
				{/each}
			</div>
		</ComponentCard>

		<ComponentCard
			title="Any size"
			description="The drawing follows its width. From 36 pixels up the format is printed; below, the glyph takes its place."
			class="mx-auto max-w-4xl"
			code={`<FileFormat name="budget.xlsx" class="size-4" />
<FileFormat name="budget.xlsx" size="small" />
<FileFormat name="budget.xlsx" class="size-8" />
<FileFormat name="budget.xlsx" />
<FileFormat name="budget.xlsx" size="large" />
<FileFormat name="budget.xlsx" class="size-24" />`}
		>
			<div class="gap-xl flex w-full flex-wrap items-end justify-center">
				<FileFormat name="budget.xlsx" class="size-4" />
				<FileFormat name="budget.xlsx" size="small" />
				<FileFormat name="budget.xlsx" class="size-8" />
				<FileFormat name="budget.xlsx" />
				<FileFormat name="budget.xlsx" size="large" />
				<FileFormat name="budget.xlsx" class="size-24" />
			</div>
		</ComponentCard>

		<ComponentCard
			title="Colours and glyphs of your own"
			description="A colour role replaces the format's own, a CSS variable sets any other colour, and an icon replaces the glyph."
			class="mx-auto max-w-4xl"
			code={`<FileFormat name="notes.md" variant="soft" color="neutral" />
<FileFormat name="plan.docx" color="primary" />
<FileFormat format="acme" icon={cubeIconFill} class="[--file-format-color:#7c3aed]" />`}
		>
			<div class="gap-xl flex w-full flex-wrap items-center justify-center">
				<FileFormat name="notes.md" size="large" variant="soft" color="neutral" />
				<FileFormat name="plan.docx" size="large" color="primary" />
				<FileFormat
					format="acme"
					size="large"
					icon={cubeIconFill}
					class="[--file-format-color:#7c3aed]"
				/>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
