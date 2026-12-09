import { useUndoStack, type UndoStack } from '$lib/utils/useUndoStack.svelte.js';
import { fail } from './ganttChart.intl.js';
import type { GanttChartState } from './ganttChart.state.svelte.js';
import type {
	GanttAssignment as Assign,
	GanttAssignmentMutationKind,
	GanttDependency as Dep,
	GanttDependencyMutationKind,
	GanttMutationSource,
	GanttSelection as Sel,
	GanttTask as Task,
	GanttTaskMutationKind
} from './ganttChart.types.js';
import { cloneAssign, cloneDep, cloneTask, valSig } from './ganttChart.view.js';

export type GanttModelSnapshot<T extends object, D extends object, A extends object> = Readonly<{
	tasks: readonly Task<T>[];
	dependencies: readonly Dep<D>[];
	assignments: readonly Assign<A>[];
	selection: Sel;
}>;
export type GanttModelCommit<T extends object, D extends object, A extends object> = Readonly<{
	before: GanttModelSnapshot<T, D, A>;
	after: GanttModelSnapshot<T, D, A>;
	source: GanttMutationSource;
	title: string;
	taskKind?: GanttTaskMutationKind | 'schedule';
	dependencyKind?: GanttDependencyMutationKind;
	assignmentKind?: GanttAssignmentMutationKind;
	historyDirection?: GanttHistoryDirection;
}>;
export type GanttHistoryDirection = 'undo' | 'redo';
type Entry<T extends object, D extends object, A extends object> = GanttModelCommit<T, D, A> &
	Readonly<{ beforeSig: string; afterSig: string; ctxSig: string }>;

export class GanttChartHistory<
	T extends object,
	D extends object,
	R extends object,
	A extends object
> {
	#stack: UndoStack<Entry<T, D, A>> = useUndoStack({
		limit: () => this.#limit(),
		signatureOf: (e) => ({ before: e.beforeSig, after: e.afterSig })
	});

	constructor(
		private readonly chart: GanttChartState<T, D, R, A>,
		private readonly restore: (
			t: GanttModelSnapshot<T, D, A>,
			c: GanttModelCommit<T, D, A>,
			d: GanttHistoryDirection
		) => boolean
	) {}

	record(commit: GanttModelCommit<T, D, A>): (() => void) | undefined {
		if (commit.source === 'history' || !this.chart.interactions.history || !this.#limit())
			return undefined;
		const [beforeSig, afterSig] = [
			getModelSignature(commit.before),
			getModelSignature(commit.after)
		];
		if (beforeSig === afterSig) return undefined;
		const entry: Entry<T, D, A> = { ...commit, beforeSig, afterSig, ctxSig: this.#ctxSig() };
		this.#stack.push(entry);
		return () => {
			if (this.#stack.peekPast() === entry) this.#stack.remove(entry);
			else this.#stack.clearPast();
			this.#stack.clearFuture();
		};
	}

	canUndo = () => this.#can('undo');
	canRedo = () => this.#can('redo');
	undo = () => this.#move('undo');
	redo = () => this.#move('redo');

	#can(dir: GanttHistoryDirection): boolean {
		if (!this.chart.interactions.history || !this.#limit()) return false;
		const e = dir === 'undo' ? this.#stack.peekPast() : this.#stack.peekFuture();
		return Boolean(e && this.#isCurrent(e, dir === 'undo' ? e.afterSig : e.beforeSig));
	}

	#move(dir: GanttHistoryDirection): boolean {
		if (!this.chart.interactions.history || !this.#limit()) return false;
		if (this.chart.disabled) fail('disabled', 'GanttChart is disabled.');
		if (this.chart.loading) fail('invalid-operation', 'GanttChart is loading.');
		const e = dir === 'undo' ? this.#stack.peekPast() : this.#stack.peekFuture();
		if (!e) return false;
		if (!this.#isCurrent(e, dir === 'undo' ? e.afterSig : e.beforeSig))
			fail('stale-transaction', `Model changed before ${dir}.`);
		if (!this.restore(dir === 'undo' ? e.before : e.after, e, dir)) return false;
		if (dir === 'undo') this.#stack.undo();
		else this.#stack.redo();
		return true;
	}

	#isCurrent = (e: Entry<T, D, A>, expected: string) =>
		e.ctxSig === this.#ctxSig() &&
		getModelSignature({
			tasks: this.chart.tasks,
			dependencies: this.chart.dependencies,
			assignments: this.chart.assignments,
			selection: this.chart.selection
		}) === expected;

	#ctxSig = () =>
		valSig({
			resources: this.chart.resources,
			calendars: this.chart.calendars,
			projectCalendarId: this.chart.projectCalendarId,
			timeZone: this.chart.timeZone
		});

	#limit(): number {
		const lim =
			this.chart.interactionOptions?.history === false
				? 0
				: (this.chart.interactionOptions?.history?.limit ?? 50);
		if (Number.isInteger(lim) && lim >= 0) return lim;
		return fail('invalid-prop', 'historyLimit must be a non-negative integer.', {
			historyLimit: lim
		});
	}
}

export const getModelSignature = <T extends object, D extends object, A extends object>(
	s: GanttModelSnapshot<T, D, A>
): string =>
	valSig({
		tasks: s.tasks.map(cloneTask),
		dependencies: s.dependencies.map(cloneDep),
		assignments: s.assignments.map(cloneAssign)
	});
