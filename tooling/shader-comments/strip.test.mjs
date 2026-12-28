import assert from 'node:assert/strict';
import test from 'node:test';
import { stripShaderComments } from './strip.mjs';

test('only the comments inside a shader go', () => {
	const code = [
		'// @license kept',
		'const size = 3;',
		'const shader = `#version 300 es',
		'// gone',
		'void main() {',
		'  // gone ${size}',
		'\t// gone too',
		'  float a = ${size}.0; // stays with its line',
		'}`;',
		'// kept'
	].join('\n');
	const lines = stripShaderComments(code).split('\n');

	assert.deepEqual(
		lines,
		code.split('\n').filter((line) => !/^\/\/ gone|^\t\/\/ gone/.test(line))
	);
});

test('a module without a shader is left as it is', () => {
	const code = 'const sample = `\n// a comment in a code sample\n`;';
	assert.equal(stripShaderComments(code), code);
});
