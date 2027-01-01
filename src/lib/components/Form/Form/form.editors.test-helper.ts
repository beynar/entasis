import { render } from 'svelte/server';
import FormEditorsHarness from './FormEditorsHarness.test.svelte';
import type { FormInputs } from './form.js';

export const renderFormEditors = (inputs: FormInputs) =>
	render(FormEditorsHarness, { props: { inputs } }).body;
