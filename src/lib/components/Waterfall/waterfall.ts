import type { WaterfallItem } from './waterfall.props.js';

export function waterfallSteps(data: readonly WaterfallItem[]) {
	let balance: number | null = 0;
	let min = 0;
	let max = 0;
	const steps = data.map((item, index) => {
		const type = item.type ?? (index === 0 ? 'absolute' : 'change');
		const from = type === 'change' ? balance : 0;
		const amount = item.value != null && Number.isFinite(item.value) ? item.value : null;
		// Totals read the balance. Only an absolute can restore it after a gap.
		if (type !== 'total') {
			const next = from !== null && amount !== null ? from + amount : null;
			balance = Number.isFinite(next) ? next : null;
		}
		if (balance !== null) {
			min = Math.min(min, balance);
			max = Math.max(max, balance);
		}
		return { ...item, type, from, to: balance, value: type === 'total' ? balance : amount };
	});
	return { steps, min, max };
}
