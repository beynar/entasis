<script lang="ts" module>
	import * as en from '$lib/i18n/en.messages.js';
	import { useScopedI18n } from '$lib/i18n/scoped.svelte.js';

	const I18N = { seekTitle: en.seekTitle };
</script>

<script lang="ts">
	import type { Colors, Sizes } from '$lib/types/theme.js';
	import type { Snippet } from 'svelte';
	import type { AudioPlayerVariant, AudioPlayerWaveformVariant } from './audioPlayer.props.js';
	import type { AudioPlayerState } from './audioPlayer.state.svelte.js';
	import type { useAudioPlayerTheme } from './audioPlayer.theme.js';
	import { clampRange, toPercent } from '$lib/utils/range.js';
	import { formatAudioPlayerTime } from './audioPlayer.time.js';
	import { getAudioPlayerBarFill, getAudioPlayerBarHeight } from './audioPlayer.waveform.js';

	type AudioPlayerClasses = ReturnType<typeof useAudioPlayerTheme>;

	let {
		player,
		classes,
		size,
		color,
		variant,
		waveformVariant,
		waveformSamples,
		disabled = false,
		title,
		seek
	}: {
		player: AudioPlayerState;
		classes: AudioPlayerClasses;
		size: Sizes;
		color: Colors;
		variant: AudioPlayerVariant;
		waveformVariant: AudioPlayerWaveformVariant;
		waveformSamples: number[];
		disabled?: boolean;
		title: string;
		seek?: Snippet<[AudioPlayerState]>;
	} = $props();
	const t = $derived(useScopedI18n(I18N));

	const max = $derived(Math.max(0, player.duration));
	const current = $derived(clampRange(player.currentTime, 0, max));
	const played = $derived(max > 0 ? toPercent(player.currentTime, 0, max) : 0);
	const buffered = $derived(max > 0 ? toPercent(player.buffered, 0, max) : 0);
	const inert = $derived(disabled || max <= 0);

	const onSeek = (event: Event & { currentTarget: HTMLInputElement }) => {
		const time = Number(event.currentTarget.value);
		player.runInteraction(() => player.seekTo(time));
	};
</script>

{#snippet input()}
	<input
		data-slot={variant === 'track' ? 'audio-player-track-input' : 'audio-player-waveform-input'}
		class={variant === 'track' ? classes.trackInput() : classes.waveformInput()}
		type="range"
		aria-label={t.seekTitle(title)}
		aria-valuetext={formatAudioPlayerTime(current, max)}
		min={0}
		{max}
		step={0.1}
		value={current}
		disabled={inert}
		oninput={onSeek}
		onchange={onSeek}
	/>
{/snippet}

{#if seek}
	{@render seek(player)}
{:else if variant === 'track'}
	<div
		data-slot="audio-player-track"
		data-color={color}
		class={classes.track({ size, disabled: inert })}
	>
		<span
			data-slot="audio-player-track-buffered"
			class={classes.trackBuffered({ size })}
			style:width={`${buffered}%`}
		></span>
		<span
			data-slot="audio-player-track-range"
			data-color={color}
			class={classes.trackRange({ size })}
			style:width={`${played}%`}
		></span>
		{@render input()}
	</div>
{:else}
	<div
		data-slot="audio-player-waveform"
		data-color={color}
		class={classes.waveform({ size, variant: waveformVariant, disabled: inert })}
	>
		<div
			data-slot="audio-player-waveform-bars"
			class={classes.waveformBars({ variant: waveformVariant })}
			style:grid-template-columns={`repeat(${waveformSamples.length}, minmax(1px, 1fr))`}
			aria-hidden="true"
		>
			{#each waveformSamples as sample, index (index)}
				<span
					data-slot="audio-player-waveform-bar"
					class={classes.waveformBar({ variant: waveformVariant })}
					style:height={getAudioPlayerBarHeight(sample)}
				>
					<span
						data-slot="audio-player-waveform-bar-buffered"
						class={classes.waveformBarBuffered()}
						style:width={getAudioPlayerBarFill(index, waveformSamples.length, buffered)}
					></span>
					<span
						data-slot="audio-player-waveform-bar-fill"
						data-color={color}
						class={classes.waveformBarFill()}
						style:width={getAudioPlayerBarFill(index, waveformSamples.length, played)}
					></span>
				</span>
			{/each}
		</div>
		{@render input()}
	</div>
{/if}
