// `fieldSchemas`, for an app that checks a value with Valibot. The fields themselves use the lighter
// checks of `schemas.ts`; `schemas.test.ts` holds the two to the same answers.

import {
	any,
	array,
	boolean,
	date,
	email,
	instance,
	literal,
	minLength,
	minValue,
	nonEmpty,
	nullable,
	number,
	object,
	pipe,
	strictTuple,
	string,
	transform,
	union,
	url,
	looseObject,
	optional,
	type BaseIssue,
	type BaseSchema
} from 'valibot';
import type * as checks from './checks.js';
import type { InputType } from './field.js';
import { buildSchemas } from './schemas.js';

type Schemas = Record<InputType, BaseSchema<unknown, unknown, BaseIssue<unknown>>>;

export const fieldSchemas = /* @__PURE__ */ buildSchemas({
	any,
	array,
	boolean,
	date,
	email,
	instance,
	literal,
	minLength,
	minValue,
	nonEmpty,
	nullable,
	number,
	object,
	pipe,
	strictTuple,
	string,
	transform,
	union,
	url,
	looseObject: () => looseObject({}),
	optional: (schema: Schemas[InputType]) => optional(nullable(schema, null), null)
} as unknown as typeof checks) as unknown as { required: Schemas; optional: Schemas };
