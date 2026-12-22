import { render } from 'svelte/server';
import HydrationForm from './HydrationForm.test.svelte';

export const renderForm = () => render(HydrationForm).body;
