import { error } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { render } from 'svelte/server';
import { Background } from '$lib/components/Background/index.js';
import { SHAPES, TEXTURES } from '../../components/background/backgroundCode.js';

/** A Background without an entrance as a page gets it: its markup, before any script runs. */
export const GET: RequestHandler = ({ url }) => {
	const shape = SHAPES.find((name) => name === url.searchParams.get('shape'));
	const texture = TEXTURES.find(({ value }) => value === url.searchParams.get('texture'))?.value;
	if (!shape || !texture) error(400, 'There is no such shape or texture.');
	const { body } = render(Background, {
		props: {
			shape,
			texture: texture === 'none' ? undefined : texture,
			entrance: false,
			class: 'h-64 rounded-xl'
		}
	});
	return new Response(body, { headers: { 'content-type': 'text/html; charset=utf-8' } });
};
