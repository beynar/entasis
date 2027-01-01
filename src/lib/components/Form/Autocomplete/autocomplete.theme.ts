// The text input and the suggestion list start from Combobox's look; the separate registry key lets
// an app restyle one without the other.
import { comboboxTheme } from '../Combobox/combobox.theme.js';
import {
	setComponentTheme,
	useComponentTheme,
	type InferComponentTheme
} from '$lib/utils/cva/index.js';

export const autocompleteTheme = { ...comboboxTheme };

export type AutocompleteTheme = typeof autocompleteTheme;
export type AutocompleteThemeProps = InferComponentTheme<AutocompleteTheme>;
export const setAutocompleteTheme = setComponentTheme<AutocompleteTheme>('autocomplete');
export const useAutocompleteTheme = useComponentTheme('autocomplete', autocompleteTheme);
