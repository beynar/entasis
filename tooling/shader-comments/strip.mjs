// Takes the comments out of the shaders in dist/: they are inside strings, where no minifier looks,
// so every page would download them. Run after `svelte-package`; the sources keep theirs.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const SHADER = /#version 300 es|\bgl_(FragCoord|FragColor|Position)\b/;
const PARTS = new Set([
	ts.SyntaxKind.NoSubstitutionTemplateLiteral,
	ts.SyntaxKind.TemplateHead,
	ts.SyntaxKind.TemplateMiddle,
	ts.SyntaxKind.TemplateTail
]);

/** The code of a module without the lines of its template strings that are only a comment. */
export function stripShaderComments(code) {
	if (!SHADER.test(code)) return code;
	const file = ts.createSourceFile('shader.js', code, ts.ScriptTarget.Latest, true);
	let result = '';
	let at = 0;
	const visit = (node) => {
		if (PARTS.has(node.kind)) {
			const start = node.getStart(file);
			result += code.slice(at, start);
			result += code.slice(start, node.end).replace(/^[ \t]*\/\/[^\n]*\n/gm, '');
			at = node.end;
		}
		ts.forEachChild(node, visit);
	};
	visit(file);
	return result + code.slice(at);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const dist = path.resolve('dist');
	for (const name of await readdir(dist, { recursive: true })) {
		if (!name.endsWith('.js') || /\.test\b/.test(name)) continue;
		const file = path.join(dist, name);
		const code = await readFile(file, 'utf8');
		const stripped = stripShaderComments(code);
		if (stripped === code) continue;
		await writeFile(file, stripped);
		console.log(`${name}: ${code.length - stripped.length} characters of shader comments left out`);
	}
}
