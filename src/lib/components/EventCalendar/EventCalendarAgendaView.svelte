<script lang="ts" generics="T extends object, R extends object">
	import Slot from '$lib/components/Slot/Slot.svelte';
	import { untrack } from 'svelte';
	import { agendaGroups } from './eventCalendar.agenda.js';
	import { startOfZonedDay } from './eventCalendar.date.js';
	import type { EventCalendarState } from './eventCalendar.state.svelte.js';
	import { getItemColor, isSemanticColor } from './eventCalendar.theme.js';
	import type { EventCalendarOccurrence, EventCalendarSegment } from './eventCalendar.types.js';

	let { calendar: cal }: { calendar: EventCalendarState<T, R> } = $props();

	const a11y = $derived(cal.a11y);
	const msgs = $derived(cal.messages);
	const disabled = $derived(cal.disabled);
	const contained = $derived(cal.scrollMode === 'contained');
	const classes = $derived(cal.classes);
	const cv = $derived({ density: cal.density, view: 'agenda' as const, disabled });
	const profile = $derived(cal.dateProfile);
	const groups = $derived(agendaGroups(profile.visibleDays, cal.itemIndex));
	const ymd = { year: 'numeric', month: 'long', day: 'numeric' } as const;
	const hm = { hour: 'numeric', minute: '2-digit' } as const;
	const sumCls =
		'state-layer focus-visible:ring-focus/50 cursor-pointer list-none outline-none marker:content-none focus-visible:ring-2 [&::-webkit-details-marker]:hidden';
	const fmt = $derived({
		time: cal.fmt(hm),
		accDT: cal.fmt({ ...ymd, ...hm, timeZoneName: 'shortOffset' }),
		zTime: cal.fmt({ ...hm, timeZoneName: 'shortOffset' }),
		day: cal.fmt({ weekday: 'long', ...ymd }),
		wd: cal.fmt({ weekday: 'long' }),
		date: cal.fmt(ymd)
	});
	const selKey = $derived(cal.selection.kind === 'item' ? cal.selection.itemKey : null);

	$effect(() => {
		const days = groups.map((g) => g.day);
		untrack(() => a11y.setAgenda(days));
	});

	const blockDis = (e: Event) => {
		const k = (e as KeyboardEvent).key;
		if (disabled && (e.type !== 'keydown' || k === 'Enter' || k === ' ')) e.preventDefault();
	};
	const tzName = (d: Date) =>
		fmt.zTime.formatToParts(d).find((p) => p.type === 'timeZoneName')?.value ?? '';
	const timeLabel = (occ: EventCalendarOccurrence<T>, seg: EventCalendarSegment<T>) => {
		if (occ.allDay) return msgs.eventCalendarAllDay;
		const tf = tzName(seg.start) === tzName(seg.end) ? fmt.time : fmt.zTime;
		return `${tf.format(seg.start)} – ${tf.format(seg.end)}`;
	};
	const accLabel = (occ: EventCalendarOccurrence<T>) => {
		const tf = occ.allDay ? fmt.date : fmt.accDT;
		const end = occ.allDay
			? new Date(Math.max(occ.start.getTime(), occ.end.getTime() - 1))
			: occ.end;
		const r =
			occ.start.getTime() === end.getTime()
				? tf.format(occ.start)
				: occ.allDay
					? tf.formatRange(occ.start, end)
					: `${tf.format(occ.start)} – ${tf.format(end)}`;
		return `${occ.item.title}, ${r}`;
	};
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	role={contained ? 'region' : undefined}
	aria-label={contained ? profile.title : undefined}
	tabindex={contained ? 0 : undefined}
	class={contained ? 'h-full min-h-0 overflow-auto' : 'overflow-visible'}
>
	<div
		role="list"
		aria-label={`${msgs.eventCalendarAgendaView}: ${profile.title}`}
		data-event-calendar-part="agenda"
		data-time-zone={cal.timeZone}
		data-day-count={profile.visibleDays.length}
		class={classes.agenda(cv)}
	>
		{#each groups as group (group.day)}
			{@const dayStart = startOfZonedDay(group.day, cal.timeZone)}
			<div role="listitem">
				<details
					open
					data-event-calendar-part="agenda-day"
					data-day={group.day}
					data-count={group.entries.length}
					class={classes.agendaDay(cv)}
				>
					<summary
						aria-label={`${fmt.day.format(dayStart)}, ${msgs.eventCalendarEventCount(group.entries.length)}`}
						aria-disabled={disabled}
						tabindex={disabled ? -1 : 0}
						data-event-calendar-agenda-date-gutter
						class={`${sumCls} bg-surface-raised/45 sticky top-[var(--event-calendar-sticky-offset)] z-20 flex min-h-10 items-center justify-between gap-4 px-4 py-2 text-xs [--state-hover-opacity:0] focus-visible:ring-inset`}
						onclick={blockDis}
						onkeydown={blockDis}
						{@attach (node: HTMLElement) => untrack(() => a11y.regDay(group.day, node))}
					>
						<time datetime={group.day} class="contents" aria-hidden="true">
							<span class="text-neutral/90 min-w-0 truncate font-semibold">
								{fmt.wd.format(dayStart)}
							</span>
							<span class="text-neutral/55 shrink-0 tabular-nums">{fmt.date.format(dayStart)}</span>
						</time>
					</summary>
					<ol>
						{#each group.entries as entry (`${group.day}:${entry.occurrence.key}`)}
							{@const occ = entry.occurrence}
							{@const isSelected = selKey === occ.key}
							{@const color = isSemanticColor(occ.item.color) ? occ.item.color : 'neutral'}
							<li
								data-event-calendar-part="agenda-item"
								data-occurrence-key={occ.key}
								data-segment-key={entry.segment.key}
								data-selected={isSelected || undefined}
								data-color={color}
								style:--event-calendar-item-color={getItemColor(occ)}
								class={classes.agendaItem({ ...cv, color, selected: isSelected })}
							>
								<div class="flex min-w-0 items-stretch">
									<button
										type="button"
										aria-label={accLabel(occ)}
										aria-pressed={isSelected}
										{disabled}
										data-event-calendar-agenda-control
										class={classes.itemControl({
											...cv,
											color,
											selected: false,
											class:
												'min-h-11 flex-1 rounded-none border-0 bg-transparent py-0 ps-6 pe-4 [--state-hover-opacity:0.06] focus-visible:ring-inset'
										})}
										onclick={(e) => cal.activateItem(occ, e)}
										ondblclick={(e) =>
											cal.eventHandlers.onItemDoubleClick?.({ occurrence: occ, event: e })}
										onfocus={() => a11y.onOccFocus(occ.key, entry.segment.day)}
										{@attach (node: HTMLElement) => untrack(() => a11y.regOcc(occ.key, node))}
									>
										<Slot
											render={cal.renderers.item ?? defaultContent}
											payload={{
												occurrence: occ,
												segment: entry.segment,
												view: 'agenda' as const,
												isSelected,
												isDragging: false,
												defaultContent,
												markerContent,
												titleContent,
												timeContent
											}}
										/>
									</button>
									{#if cal.renderers.agendaDetails}
										<details
											class="w-10 shrink-0 self-center open:w-[min(20rem,70%)]"
											data-event-calendar-agenda-disclosure
										>
											<summary
												aria-label={msgs.eventCalendarDetails(occ.item.title)}
												aria-disabled={disabled}
												tabindex={disabled ? -1 : 0}
												class={`${sumCls} text-neutral/55 grid size-9 place-items-center rounded`}
												onclick={blockDis}
												onkeydown={blockDis}
											>
												<span aria-hidden="true">•••</span>
											</summary>
											<div
												data-event-calendar-part="agenda-details"
												class={classes.agendaDetails({
													...cv,
													color,
													class: 'border-neutral-muted mt-1 border-t px-2 py-2'
												})}
											>
												<Slot render={cal.renderers.agendaDetails} payload={{ occurrence: occ }} />
											</div>
										</details>
									{/if}
								</div>
							</li>
							{#snippet defaultContent()}
								<span
									class="grid min-w-0 grid-cols-[8rem_0.5rem_minmax(0,1fr)] items-center gap-x-3 @max-[28rem]/event-calendar:grid-cols-[5.5rem_0.5rem_minmax(0,1fr)]"
								>
									{@render timeContent()}{@render markerContent()}{@render titleContent()}
								</span>
							{/snippet}
							{#snippet markerContent()}<span
									aria-hidden="true"
									class="size-2 rounded-full bg-[var(--event-calendar-item-color)]"
								></span>{/snippet}
							{#snippet titleContent()}<span
									class="text-neutral/90 min-w-0 truncate text-sm font-normal"
								>
									{occ.item.title}
								</span>{/snippet}
							{#snippet timeContent()}<time
									datetime={entry.segment.start.toISOString()}
									class="text-neutral/70 truncate text-xs tabular-nums"
								>
									{timeLabel(occ, entry.segment)}
								</time>{/snippet}
						{/each}
					</ol>
				</details>
			</div>
		{/each}
	</div>
</div>
