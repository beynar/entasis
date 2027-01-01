import type { FieldType, FieldValue, InputProps } from './field.js';
import {
	createFieldState,
	type FieldState,
	type FieldValidatorResult
} from './field.state.svelte.js';

/** A bindable prop of a component: only its own script can read and write it. */
type Bound<V> = [read: () => V, write: (value: V) => void];

/** What an input leaves in the rest of its props for its field. `Field` keeps them off the page. */
export type InputFieldProps<T extends FieldType> = Pick<
	InputProps<T>,
	'disabled' | 'readOnly' | 'messages' | 'required' | 'name' | 'visible'
> & {
	// Methods, so an input may promise its app a narrower value than the field knows of.
	onValidate?(value: FieldValue<T>): FieldValidatorResult;
	onValueChange?(value: FieldValue<T> | null): void;
};

type FieldOptions<T extends FieldType> = Parameters<typeof createFieldState<T>>[0];

/**
 * The field of an input: `props` are the ones it was given, `own` what this input decides itself,
 * which wins over them.
 */
export const createInputField = <
	T extends FieldType,
	V extends FieldValue<T> | null | undefined = FieldValue<T> | null | undefined
>(
	props: () => InputFieldProps<T>,
	own: Pick<FieldOptions<T>, 'id' | 'type'> & Partial<FieldOptions<T>>,
	bound: { value: Bound<V>; errors: Bound<string[] | boolean>; focused: Bound<boolean> }
): FieldState<T> => {
	const { value, errors, focused } = bound;
	const options = {
		get value() {
			return value[0]();
		},
		set value(next) {
			value[1](next);
		},
		get errors() {
			return errors[0]();
		},
		set errors(next) {
			errors[1](next);
		},
		get focused() {
			return focused[0]();
		},
		set focused(next) {
			focused[1](next);
		},
		get disabled() {
			return props().disabled;
		},
		get readOnly() {
			return props().readOnly;
		},
		get messages() {
			return props().messages;
		},
		get required() {
			return props().required ?? false;
		},
		get name() {
			return props().name;
		},
		get visible() {
			return props().visible;
		},
		get onValidate() {
			return props().onValidate;
		},
		get onValueChange() {
			return props().onValueChange;
		}
	};
	return createFieldState<T>(
		Object.defineProperties(options, Object.getOwnPropertyDescriptors(own)) as FieldOptions<T>
	);
};
