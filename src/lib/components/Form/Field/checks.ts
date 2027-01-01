// The few checks a field needs, with the names and the answers of the validation library they
// replace: 20 KB of it came with every field.

/** What a check refused: the message a person sees is derived from it. */
export type CheckIssue = {
	kind: 'schema' | 'validation';
	type: string;
	input: unknown;
	requirement?: unknown;
};
type Data = { value: unknown; typed?: boolean; issues?: CheckIssue[] };
type Step = { kind: 'schema' | 'validation' | 'transformation'; run: (data: Data) => Data };
export type Check = Step & { kind: 'schema' };

const refuse = (data: Data, kind: CheckIssue['kind'], type: string, requirement?: unknown) => {
	(data.issues ??= []).push({ kind, type, input: data.value, requirement });
	return data;
};
const schema = (type: string, accepts: (value: unknown) => boolean): Check => ({
	kind: 'schema',
	run: (data) => {
		if (!accepts(data.value)) return refuse(data, 'schema', type);
		data.typed = true;
		return data;
	}
});
const rule = (type: string, holds: (value: never) => boolean, requirement?: unknown): Step => ({
	kind: 'validation',
	run: (data) =>
		data.typed && !holds(data.value as never) ? refuse(data, 'validation', type, requirement) : data
});
/** Runs the check of one part of a value and keeps what it says. */
const part = (data: Data, check: Check, value: unknown) => {
	const own = check.run({ value });
	if (own.issues) data.issues = [...(data.issues ?? []), ...own.issues];
	if (!own.typed) data.typed = false;
	return own.value;
};

export const any = () => schema('any', () => true);
export const unknown = any;
export const string = () => schema('string', (value) => typeof value === 'string');
export const boolean = () => schema('boolean', (value) => typeof value === 'boolean');
export const number = () =>
	schema('number', (value) => typeof value === 'number' && !Number.isNaN(value));
export const date = () =>
	schema('date', (value) => value instanceof Date && !Number.isNaN(value.getTime()));
export const literal = (expected: unknown) => schema('literal', (value) => value === expected);
export const instance = (type: new (...args: never[]) => unknown) =>
	schema('instance', (value) => value instanceof type);
export const looseObject = (): Check => ({
	kind: 'schema',
	run: (data) => {
		if (!data.value || typeof data.value !== 'object') return refuse(data, 'schema', 'object');
		return { value: Object.fromEntries(Object.entries(data.value)), typed: true };
	}
});

export const array = (item: Check): Check => ({
	kind: 'schema',
	run: (data) => {
		if (!Array.isArray(data.value)) return refuse(data, 'schema', 'array');
		data.typed = true;
		data.value = Array.from(data.value, (value) => part(data, item, value));
		return data;
	}
});
export const strictTuple = (items: Check[]): Check => ({
	kind: 'schema',
	run: (data) => {
		const input = data.value;
		if (!Array.isArray(input)) return refuse(data, 'schema', 'strict_tuple');
		data.typed = true;
		data.value = items.map((item, index) => part(data, item, input[index]));
		if (items.length < input.length) {
			data.typed = false;
			(data.issues ??= []).push({
				kind: 'schema',
				type: 'strict_tuple',
				input: input[items.length]
			});
		}
		return data;
	}
});
export const object = (entries: Record<string, Check>): Check => ({
	kind: 'schema',
	run: (data) => {
		const input = data.value as Record<string, unknown> | null;
		if (!input || typeof input !== 'object') return refuse(data, 'schema', 'object');
		data.typed = true;
		const value: Record<string, unknown> = (data.value = {});
		for (const key in entries) {
			if (key in input) value[key] = part(data, entries[key], input[key]);
			else {
				data.typed = false;
				(data.issues ??= []).push({ kind: 'schema', type: 'object', input: undefined });
			}
		}
		return data;
	}
});
/** The first option that accepts the value; when only one half accepts it, what that one says. */
export const union = (options: Check[]): Check => ({
	kind: 'schema',
	run: (data) => {
		const answers = options.map((option) => option.run({ value: data.value }));
		const accepted = answers.find((answer) => answer.typed && !answer.issues);
		if (accepted) return accepted;
		const typed = answers.filter((answer) => answer.typed);
		const close = typed.length ? typed : answers;
		if (close.length === 1) return close[0];
		refuse(data, 'schema', 'union');
		if (typed.length) data.typed = true;
		return data;
	}
});
/** `null`, and `undefined` with it when `absent`, are fine and read as `null`. */
const orNull = (check: Check, absent: boolean): Check => ({
	kind: 'schema',
	run: (data) => {
		if (data.value !== null && !(absent && data.value === undefined)) return check.run(data);
		return { value: null, typed: true };
	}
});
export const nullable = (check: Check) => orNull(check, false);
export const optional = (check: Check) => orNull(check, true);

export const pipe = (...steps: [Check, ...Step[]]): Check => ({
	kind: 'schema',
	run: (data) => {
		for (const step of steps) {
			if (data.issues && step.kind !== 'validation') {
				data.typed = false;
				break;
			}
			data = step.run(data);
		}
		return data;
	}
});
export const transform = (change: (value: unknown) => unknown): Step => ({
	kind: 'transformation',
	run: (data) => {
		data.value = change(data.value);
		return data;
	}
});
export const check = (holds: (value: unknown) => boolean) => rule('check', holds);
export const nonEmpty = () => rule('non_empty', (value: ArrayLike<unknown>) => value.length > 0);
export const minLength = (least: number) =>
	rule('min_length', (value: ArrayLike<unknown>) => value.length >= least, least);
export const minValue = (least: number) =>
	rule('min_value', (value: number) => value >= least, least);
const EMAIL = /^[\w+-]+(?:\.[\w+-]+)*@[\da-zA-Z]+(?:[.-][\da-zA-Z]+)*\.[a-zA-Z]{2,}$/u;
export const email = () => rule('email', (value: string) => EMAIL.test(value));
export const url = () =>
	rule('url', (value: string) => {
		try {
			return !!new URL(value);
		} catch {
			return false;
		}
	});

export const safeParse = (check: Check, value: unknown) => {
	const { value: output, issues = [] } = check.run({ value });
	return { success: issues.length === 0, output, issues };
};
