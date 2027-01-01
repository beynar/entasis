// How a component holds an edytor controller, and follows the state it publishes.
import { untrack } from 'svelte';

type Published<S> = { readonly state: S; subscribe: (listener: (state: S) => void) => () => void };

/** The state `get()`'s controller publishes, kept up to date (`undefined` while there is none). */
export const useControllerState = <C extends Published<unknown> | null | undefined>(
	get: () => C
) => {
	type State = C extends Published<infer S> ? S : undefined;
	let current = $state(untrack(get)?.state as State);
	$effect(() => {
		const controller = get();
		current = controller?.state as State;
		return controller?.subscribe((next) => (current = next as State));
	});
	return {
		get current() {
			return current;
		}
	};
};

/** The controller `create` makes, made again when what it reads changes, and destroyed in turn. */
export const useController = <C extends { destroy: () => void }>(
	create: () => C | null | undefined | false
) => {
	let current = $state.raw<C | null>(null);
	$effect(() => {
		const made = create() || null;
		current = made;
		return () => {
			made?.destroy();
			current = null;
		};
	});
	return {
		get current() {
			return current;
		}
	};
};
