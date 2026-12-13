type Step = { id: string | number; caption: string; inspectable: boolean };

// A chart is one tab stop. Keep the active step by identity across reorders.
export function useChartSteps(steps: () => readonly Step[]) {
	let focused = $state<Step['id']>();
	let inspected = $state<Step['id']>();
	const available = $derived(steps().filter((step) => step.inspectable));
	const active = $derived(available.find((item) => item.id === focused)?.id ?? available[0]?.id);
	const detail = $derived(available.find((item) => item.id === inspected)?.caption);
	$effect(() => {
		if (detail === undefined) inspected = undefined;
	});
	return {
		get detail() {
			return detail;
		},
		inspect(id: Step['id']) {
			inspected = inspected === id ? undefined : id;
		},
		tabindex: (id: Step['id']) => (id === active ? 0 : -1),
		focus(id: Step['id']) {
			focused = id;
		},
		navigate(event: KeyboardEvent) {
			if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
			const step = event.currentTarget as HTMLElement;
			const rtl = getComputedStyle(step).direction === 'rtl';
			const items = Array.from(
				step.parentElement!.querySelectorAll<HTMLElement>(':scope > li[tabindex]')
			);
			const index = items.indexOf(step);
			let target: HTMLElement | undefined;
			switch (event.key) {
				case 'Home':
					target = items[0];
					break;
				case 'End':
					target = items.at(-1);
					break;
				case 'ArrowDown':
					target = items[index + 1];
					break;
				case 'ArrowUp':
					target = items[index - 1];
					break;
				case 'ArrowRight':
					target = items[index + (rtl ? -1 : 1)];
					break;
				case 'ArrowLeft':
					target = items[index + (rtl ? 1 : -1)];
					break;
				default:
					return;
			}
			event.preventDefault();
			target?.focus();
		}
	};
}
