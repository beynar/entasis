import { BROWSER } from 'esm-env';
import type { Attachment } from 'svelte/attachments';

export type PortalContainerSource =
	HTMLElement | ShadowRoot | (() => HTMLElement | ShadowRoot | null | undefined);

type ContainerSource = () => PortalContainerSource | undefined;
const sources: ContainerSource[] = [];

export function registerPortalContainer(source: ContainerSource) {
	if (!BROWSER) return () => {};
	sources.push(source);
	return () => {
		const i = sources.lastIndexOf(source);
		if (i >= 0) sources.splice(i, 1);
	};
}

export function resolvePortalContainer(node: Node): HTMLElement | ShadowRoot | null {
	for (let i = sources.length - 1; i >= 0; i--) {
		const src = sources[i]();
		const el = typeof src === 'function' ? src() : src;
		if (el?.isConnected) return el;
	}
	const root = node.getRootNode();
	if (typeof ShadowRoot !== 'undefined' && root instanceof ShadowRoot) return root;
	return node.ownerDocument?.body ?? null;
}

export function portal(target?: Element): Attachment<HTMLElement> {
	return (node) => {
		const mount = target ?? resolvePortalContainer(node);
		if (!mount) return;
		mount.appendChild(node);
		return () => node.remove();
	};
}
