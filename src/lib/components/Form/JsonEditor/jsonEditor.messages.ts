// Says a validator issue to the user, from the i18n catalog (law 11). The schema's own
// `errorMessage` wins, as the app's wording for that value.
import type { Messages } from '$lib/i18n/en.js';
import * as en from '$lib/i18n/en.messages.js';
import type { FieldMessages } from '../Field/field.messages.js';
import type { JsonType } from './jsonEditor.schema.js';
import type { JsonIssue } from './jsonEditor.validate.js';

/** The English words the editor and its parts show. */
export const JSON_EDITOR_I18N = {
	close: en.close,
	copyFailed: en.copyFailed,
	dragToReorder: en.dragToReorder,
	jsonAddItem: en.jsonAddItem,
	jsonAddList: en.jsonAddList,
	jsonAddObject: en.jsonAddObject,
	jsonAddProperty: en.jsonAddProperty,
	jsonChangeType: en.jsonChangeType,
	jsonClearValue: en.jsonClearValue,
	jsonCollapse: en.jsonCollapse,
	jsonCollapseAll: en.jsonCollapseAll,
	jsonCopied: en.jsonCopied,
	jsonCopy: en.jsonCopy,
	jsonDatePart: en.jsonDatePart,
	jsonDuplicate: en.jsonDuplicate,
	jsonEmptyArray: en.jsonEmptyArray,
	jsonEmptyObject: en.jsonEmptyObject,
	jsonExpand: en.jsonExpand,
	jsonExpandAll: en.jsonExpandAll,
	jsonInvalidSyntax: en.jsonInvalidSyntax,
	jsonIssueAbove: en.jsonIssueAbove,
	jsonIssueBelow: en.jsonIssueBelow,
	jsonIssueConst: en.jsonIssueConst,
	jsonIssueContains: en.jsonIssueContains,
	jsonIssueCount: en.jsonIssueCount,
	jsonIssueDependent: en.jsonIssueDependent,
	jsonIssueEnum: en.jsonIssueEnum,
	jsonIssueFormat: en.jsonIssueFormat,
	jsonIssueKeyInvalid: en.jsonIssueKeyInvalid,
	jsonIssueKeyTaken: en.jsonIssueKeyTaken,
	jsonIssueMaxItems: en.jsonIssueMaxItems,
	jsonIssueMaxProperties: en.jsonIssueMaxProperties,
	jsonIssueMinItems: en.jsonIssueMinItems,
	jsonIssueMinProperties: en.jsonIssueMinProperties,
	jsonIssueMultipleOf: en.jsonIssueMultipleOf,
	jsonIssueNotAllowed: en.jsonIssueNotAllowed,
	jsonIssueNoVariant: en.jsonIssueNoVariant,
	jsonIssueType: en.jsonIssueType,
	jsonIssueUnique: en.jsonIssueUnique,
	jsonItemCount: en.jsonItemCount,
	jsonMoved: en.jsonMoved,
	jsonMoveDown: en.jsonMoveDown,
	jsonMoveUp: en.jsonMoveUp,
	jsonOption: en.jsonOption,
	jsonPropertyCount: en.jsonPropertyCount,
	jsonPropertyName: en.jsonPropertyName,
	jsonRedone: en.jsonRedone,
	jsonRemoveValue: en.jsonRemoveValue,
	jsonRowActions: en.jsonRowActions,
	jsonTimePart: en.jsonTimePart,
	jsonTypeArray: en.jsonTypeArray,
	jsonTypeBoolean: en.jsonTypeBoolean,
	jsonTypeInteger: en.jsonTypeInteger,
	jsonTypeNull: en.jsonTypeNull,
	jsonTypeNumber: en.jsonTypeNumber,
	jsonTypeObject: en.jsonTypeObject,
	jsonTypeString: en.jsonTypeString,
	jsonUndone: en.jsonUndone,
	jsonUnset: en.jsonUnset,
	jsonVariant: en.jsonVariant,
	jsonViewLabel: en.jsonViewLabel,
	jsonViewRaw: en.jsonViewRaw,
	jsonViewTree: en.jsonViewTree
};

export type JsonEditorMessages = Pick<Messages, keyof typeof JSON_EDITOR_I18N>;

/** The catalog's name for a JSON type. */
export const jsonTypeLabel = (type: JsonType, t: JsonEditorMessages): string => {
	switch (type) {
		case 'string':
			return t.jsonTypeString;
		case 'number':
			return t.jsonTypeNumber;
		case 'integer':
			return t.jsonTypeInteger;
		case 'boolean':
			return t.jsonTypeBoolean;
		case 'object':
			return t.jsonTypeObject;
		case 'array':
			return t.jsonTypeArray;
		case 'null':
			return t.jsonTypeNull;
	}
};

/** The message for one issue. */
export const describeJsonIssue = (
	issue: JsonIssue,
	t: JsonEditorMessages,
	messages: FieldMessages
): string => {
	if (issue.message) return issue.message;
	const limit = issue.params?.limit ?? 0;
	switch (issue.code) {
		case 'required':
			return messages.required;
		case 'dependentRequired':
			return t.jsonIssueDependent(issue.params?.key ?? '');
		case 'type': {
			const expected = String(issue.params?.expected ?? '').split('|') as JsonType[];
			return t.jsonIssueType(expected.map((type) => jsonTypeLabel(type, t)).join(' / '));
		}
		case 'enum':
			return t.jsonIssueEnum;
		case 'const':
			return t.jsonIssueConst(issue.params?.expected ?? '');
		case 'minLength':
			return messages.tooShort(Number(limit));
		case 'maxLength':
			return messages.tooLong(Number(limit));
		case 'pattern':
		case 'format':
			return t.jsonIssueFormat;
		case 'email':
			return messages.email;
		case 'url':
			return messages.url;
		case 'minimum':
			return messages.rangeUnderflow(limit);
		case 'maximum':
			return messages.rangeOverflow(limit);
		case 'exclusiveMinimum':
			return t.jsonIssueAbove(limit);
		case 'exclusiveMaximum':
			return t.jsonIssueBelow(limit);
		case 'multipleOf':
			return t.jsonIssueMultipleOf(limit);
		case 'minItems':
			return t.jsonIssueMinItems(limit);
		case 'maxItems':
			return t.jsonIssueMaxItems(limit);
		case 'uniqueItems':
			return t.jsonIssueUnique;
		case 'contains':
			return t.jsonIssueContains;
		case 'additionalItems':
			return t.jsonIssueNotAllowed;
		case 'minProperties':
			return t.jsonIssueMinProperties(limit);
		case 'maxProperties':
			return t.jsonIssueMaxProperties(limit);
		case 'additionalProperties':
			return t.jsonIssueNotAllowed;
		case 'propertyNames':
			return t.jsonIssueKeyInvalid;
		case 'noVariant':
			return t.jsonIssueNoVariant;
		case 'not':
			return t.jsonIssueNotAllowed;
	}
};
