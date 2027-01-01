// The fields check with `schemas.ts`; an app gets `fieldSchemas`, the same rules in Valibot. Both
// must accept the same values, turn them into the same ones and refuse them with the same words.
import { describe, expect, test } from 'vitest';
import * as v from 'valibot';
import { en } from '$lib/i18n/en.js';
import { safeParse, type CheckIssue } from './checks.js';
import { describeFieldIssue, resolveFieldMessages } from './field.messages.js';
import { fieldSchemas } from './fieldSchemas.js';
import type { InputType } from './field.js';
import { schemas } from './schemas.js';

const DAY = new Date(5);
const FILE = new File(['a'], 'a');
const LEAVES: unknown[] = [
	...[null, undefined, '', ' ', 'a', 'abcde', 'abcdef', 'a@b.co', 'a@b', 'https://a.b', 'a:'],
	...[0, 0.5, 3, -1, NaN, true, false, DAY, new Date(NaN), FILE, new Blob(['b'])],
	...[{}, { key: 'a', value: 'b' }, { key: 'a' }, { key: 1, value: null }]
];
const VALUES: unknown[] = [
	...LEAVES,
	[],
	...LEAVES.map((leaf) => [leaf]),
	...LEAVES.map((leaf) => [leaf, DAY]),
	...LEAVES.map((leaf) => ['a', leaf]),
	[DAY, DAY, DAY]
];

const words = (issues: readonly unknown[] | undefined, type: InputType) =>
	(issues ?? []).map((issue) =>
		describeFieldIssue(issue as CheckIssue, resolveFieldMessages(en, type))
	);

describe.each(['required', 'optional'] as const)('%s schemas', (kind) => {
	test.each(Object.keys(schemas[kind]) as InputType[])('%s matches its public schema', (type) => {
		for (const value of VALUES) {
			const own = safeParse(schemas[kind][type], value);
			const shared = v.safeParse(fieldSchemas[kind][type], value);
			expect([own.success, own.output, words(own.issues, type)]).toEqual([
				shared.success,
				shared.output,
				words(shared.issues, type)
			]);
		}
	});
});
