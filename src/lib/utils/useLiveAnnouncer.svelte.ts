import { untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';

export type LivePoliteness = 'polite' | 'assertive';
export type LiveAnnouncerOptions = { politeness?: LivePoliteness };
export type LiveRegionAttributes = {
	id: string;
	role: 'status' | 'alert';
	'aria-live': LivePoliteness;
	'aria-atomic': 'true';
};

export const useLiveAnnouncer = (
	baseId: string,
	suffix = 'live',
	{ politeness = 'polite' }: LiveAnnouncerOptions = {}
) => {
	const regionId = `${baseId}-${suffix}`;
	const regionAttrs: LiveRegionAttributes = {
		id: regionId,
		role: politeness === 'assertive' ? 'alert' : 'status',
		'aria-live': politeness,
		'aria-atomic': 'true'
	};
	let message = $state('');
	let revision = 0;

	return {
		regionId,
		politeness,
		regionAttrs,
		get message() {
			return message;
		},
		announce(next: string): void {
			const cur = ++revision;
			message = '';
			queueMicrotask(() => {
				if (cur === revision) message = next;
			});
		},
		reset(): void {
			revision++;
			message = '';
		}
	};
};

/**
 * A live region for what a search finds: `message` is announced once typing settles. A region
 * that mounts already filled is skipped.
 */
export const useResultAnnouncer = (baseId: string, message: () => string) => {
	const announcer = useLiveAnnouncer(baseId);
	$effect(() => {
		const next = message();
		return untrack(() => {
			if (!next) {
				announcer.reset();
				return;
			}
			const timer = setTimeout(() => announcer.announce(next), 250);
			return () => clearTimeout(timer);
		});
	});
	return announcer;
};

export type LiveAnnouncer = ReturnType<typeof useLiveAnnouncer>;
export type LiveRegionsOptions = { settleDelay?: number; clearAfter?: number };

const SR_ONLY_CSS =
	'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0, 0, 0, 0);white-space:nowrap;border:0';

export const useLiveRegions = (
	baseId: string,
	suffix = 'live',
	{ settleDelay = 100, clearAfter = 7000 }: LiveRegionsOptions = {}
) => {
	const polite = useLiveAnnouncer(baseId, `${suffix}-polite`, { politeness: 'polite' });
	const assertive = useLiveAnnouncer(baseId, `${suffix}-assertive`, { politeness: 'assertive' });
	const clearTimers: Partial<Record<LivePoliteness, ReturnType<typeof setTimeout>>> = {};

	const cancelClear = (p: LivePoliteness) => {
		clearTimeout(clearTimers[p]);
		delete clearTimers[p];
	};

	const host: Attachment<HTMLElement> = (node) =>
		untrack(() => {
			const makeRegion = (a: LiveAnnouncer) => {
				const el = node.ownerDocument.createElement('div');
				for (const [k, v] of Object.entries(a.regionAttrs)) el.setAttribute(k, v);
				el.setAttribute('data-live-region', a.politeness);
				el.style.cssText = SR_ONLY_CSS;
				node.append(el);
				return el;
			};
			const politeEl = makeRegion(polite);
			const assertiveEl = makeRegion(assertive);
			const restore = () => {
				if (politeEl.parentNode !== node) node.append(politeEl);
				if (assertiveEl.parentNode !== node) node.append(assertiveEl);
			};
			const observer =
				typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(restore);
			observer?.observe(node, { childList: true });

			let settled = $state(settleDelay <= 0);
			const settleTimer =
				settleDelay > 0 ? setTimeout(() => (settled = true), settleDelay) : undefined;

			$effect(() => {
				politeEl.textContent = settled ? polite.message : '';
				restore();
			});
			$effect(() => {
				assertiveEl.textContent = settled ? assertive.message : '';
				restore();
			});

			return () => {
				observer?.disconnect();
				clearTimeout(settleTimer);
				cancelClear('polite');
				cancelClear('assertive');
				politeEl.remove();
				assertiveEl.remove();
			};
		});

	return {
		polite,
		assertive,
		host,
		announce(message: string, politeness: LivePoliteness = 'polite'): void {
			const a = politeness === 'assertive' ? assertive : polite;
			a.announce(message);
			cancelClear(politeness);
			if (clearAfter > 0) {
				clearTimers[politeness] = setTimeout(() => {
					delete clearTimers[politeness];
					a.reset();
				}, clearAfter);
			}
		},
		reset(): void {
			cancelClear('polite');
			cancelClear('assertive');
			polite.reset();
			assertive.reset();
		}
	};
};

export type LiveRegions = ReturnType<typeof useLiveRegions>;
