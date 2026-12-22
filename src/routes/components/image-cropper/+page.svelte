<script lang="ts">
	import DocPage from '../../DocPage.svelte';
	import ComponentCard from '../../ComponentCard.svelte';
	import { createComponentControls } from '../../componentControls.svelte.js';
	import { editControls } from '../previewControls.js';
	import { ImageCropper, type ImageCrop } from 'entasis/image-cropper';
	import { Button } from 'entasis/button';
	import { Stack } from 'entasis/stack';
	import { Avatar } from 'entasis/avatar';
	import { Dialog } from 'entasis/dialog';
	import { FileInput } from 'entasis/file-input';
	import { arrowDownIcon } from 'entasis/icons/arrowDown';

	const controls = createComponentControls([
		{
			name: 'shape',
			type: 'segmented',
			label: 'Shape',
			value: 'rectangle',
			options: ['rectangle', 'circle']
		},
		{
			name: 'format',
			type: 'segmented',
			label: 'Aspect ratio',
			value: 'Free',
			options: ['Free', '1:1', '4:3', '16:9'],
			visible: (v) => v.shape === 'rectangle'
		},
		{ name: 'toolbar', type: 'switch', label: 'Toolbar', value: true },
		...editControls
	]);
	const formats = { Free: undefined, '1:1': 1, '4:3': 4 / 3, '16:9': 16 / 9 };
	const aspectRatio = $derived(
		controls.value.shape === 'circle' ? 1 : formats[controls.value.format]
	);
	const sample = '/examples/riviera.svg';
	let source = $state<string | File>(sample);
	let editor: ReturnType<typeof ImageCropper>;
	let crop = $state<ImageCrop | null>(null);
	let ready = $state(false);
	let pending = $state(false);
	let result = $state<File | null>(null);
	let resultUrl = $state<string>();
	let error = $state('');
	let avatar = $state<Blob>();
	let avatarUrl = $state<string>();
	let avatarEditor: ReturnType<typeof ImageCropper>;
	let avatarReady = $state(false);
	let avatarError = $state(false);
	$effect(() => {
		if (!result) {
			resultUrl = undefined;
			return;
		}
		const url = URL.createObjectURL(result);
		resultUrl = url;
		return () => URL.revokeObjectURL(url);
	});
	$effect(() => {
		if (!avatar) return;
		const url = URL.createObjectURL(avatar);
		avatarUrl = url;
		return () => URL.revokeObjectURL(url);
	});
	function replace(file: File | null) {
		const next = file ?? sample;
		if (source === next) return;
		ready = false;
		source = next;
		result = null;
		error = '';
		crop = null;
	}
	async function exportImage() {
		pending = true;
		error = '';
		try {
			result = await editor.toFile('crop.png', { maxWidth: 1600, maxHeight: 1600 });
		} catch {
			error = 'The image could not be exported. Try a different file.';
		} finally {
			pending = false;
		}
	}
</script>

<DocPage
	title="ImageCropper"
	component="ImageCropper"
	subtitle="Resize the frame from any edge or corner and export the selected pixels."
	features={[
		'Eight handles',
		{ label: 'Pinch and keyboard zoom', test: 'a11y:image-cropper.keys' },
		'Rotation',
		'PNG, JPEG and WebP export'
	]}
>
	<ComponentCard
		{controls}
		description="Drag the center to move the crop, or pinch with two fingers. Focus a handle and press an arrow key for a one-pixel adjustment. Hold Shift to move ten pixels."
		code={`<ImageCropper
  bind:this={editor}
  src="/examples/riviera.svg"
  alt="Sailboat at sunset"
  bind:value={crop}${aspectRatio ? '\n  aspectRatio={' + aspectRatio + '}' : ''}
  shape="${controls.value.shape}"
  toolbar={${controls.value.toolbar}}
  readOnly={${controls.value.readOnly}}
  disabled={${controls.value.disabled}}
/>

<Button onclick={async () => file = await editor.toFile('crop.png')}>Export PNG</Button>`}
	>
		<Stack gap="lg" class="w-full max-w-2xl min-w-0">
			<div class="gap-md flex flex-wrap items-center justify-between">
				<div class="gap-sm flex flex-wrap items-center">
					<FileInput
						variant="button"
						button={{ variant: 'outline' }}
						disabled={pending}
						placeholder="Choose image"
						types={['image/*']}
						onValueChange={replace}
					/>
					{#if source !== sample}<Button
							variant="ghost"
							disabled={pending}
							onclick={() => replace(null)}
						>
							Use example
						</Button>{/if}
				</div>
				<Button
					disabled={!ready || controls.value.disabled}
					loading={pending}
					onclick={exportImage}
				>
					Export PNG
				</Button>
			</div>
			<ImageCropper
				src={source}
				alt={typeof source === 'string' ? 'Sailboat at sunset' : source.name}
				{aspectRatio}
				bind:this={editor}
				bind:value={crop}
				shape={controls.value.shape}
				toolbar={controls.value.toolbar}
				readOnly={controls.value.readOnly}
				disabled={controls.value.disabled}
				onReady={() => (ready = true)}
			/>
			{#if error}<p role="alert" class="text-danger text-sm">{error}</p>{/if}
			{#if resultUrl && result}
				<div class="gap-md bg-neutral-muted p-md flex items-center rounded-md">
					<img src={resultUrl} alt="Last exported crop" class="size-14 rounded-sm object-contain" />
					<div class="min-w-0 flex-1 text-sm">
						<p class="truncate font-medium">{result.name}</p>
						<p class="text-neutral/70">{Math.ceil(result.size / 1024)} KB</p>
					</div>
					<Button
						href={resultUrl}
						download={result.name}
						prefix={arrowDownIcon}
						variant="outline"
						size="small"
					>
						Download
					</Button>
				</div>
			{/if}
		</Stack>
	</ComponentCard>
	{#snippet examples()}
		<ComponentCard
			title="Change an avatar"
			description="The editor opens in a dialog. Cancel keeps the current picture. Saving creates a transparent PNG of up to 256 × 256 pixels."
			code={`<Dialog title="Edit avatar" trigger={{content:'Edit avatar'}}>
  {#snippet children(dialog)}
    {#await import('entasis/image-cropper') then { ImageCropper }}
      <ImageCropper bind:this={editor} {src} shape="circle" />
      <Button onclick={async () => {
        avatar = await editor.toBlob({ maxWidth: 256 });
        dialog.close();
      }}>Save avatar</Button>
    {/await}
  {/snippet}
</Dialog>`}
		>
			<div class="gap-lg flex items-center">
				<Avatar name="Ari Green" src={avatarUrl} size="large" class="size-20" />
				<Dialog
					title="Edit avatar"
					trigger={{ content: 'Edit avatar', variant: 'outline' }}
					onAfterClose={() => {
						avatarReady = false;
						avatarError = false;
					}}
				>
					{#snippet children(dialog)}
						<Stack gap="lg">
							<ImageCropper
								bind:this={avatarEditor}
								src={source}
								shape="circle"
								alt="Profile image"
								onReady={() => (avatarReady = true)}
							/>
							{#if avatarError}<p class="text-danger text-sm" role="alert">
									Could not save this avatar.
								</p>{/if}
							<div class="gap-sm flex justify-end">
								<Button variant="ghost" onclick={() => dialog.close()}>Cancel</Button>
								<Button
									disabled={!avatarReady}
									onclick={async () => {
										try {
											const blob = await avatarEditor.toBlob({ maxWidth: 256 });
											if (dialog.isOpen) {
												avatar = blob;
												dialog.close();
											}
										} catch {
											avatarError = true;
										}
									}}
								>
									Save avatar
								</Button>
							</div>
						</Stack>
					{/snippet}
				</Dialog>
			</div>
		</ComponentCard>
	{/snippet}
</DocPage>
