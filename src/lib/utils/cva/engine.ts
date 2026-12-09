/**
 * Class-variance engine vendored and trimmed from `cva`
 * (Copyright 2022 Joe Bell, Apache-2.0). The join + merge steps
 * come from `./merge.js`, where the `cn` engine is extended with the library's
 * own utility groups, and the original `defineConfig`/hooks indirection is
 * removed.
 */

import { cn } from './merge.js';
import type { ClassValue, CVA, CX, Compose } from './types.js';

export const cx: CX = cn;

const falsyToString = <T>(value: T) =>
	typeof value === 'boolean' ? `${value}` : value === 0 ? '0' : value;

export const cva: CVA = (config) => {
	if (config?.variants == null) {
		let baseCached: string | undefined;
		return (props) => {
			const base = (baseCached ??= cx(config?.base));
			return props?.class || props?.className ? cx(base, props.class, props.className) : base;
		};
	}

	const { variants, defaultVariants, base } = config;
	const variantKeys = Object.keys(variants);
	const compounds = config.compoundVariants?.length
		? config.compoundVariants.map((cv) => {
				const pairs: [string, unknown, boolean][] = [];
				for (const key in cv) {
					if (key === 'class' || key === 'className') continue;
					const sel = (cv as Record<string, unknown>)[key];
					pairs.push([key, sel, Array.isArray(sel)]);
				}
				return { pairs, c: cv.class, cn: cv.className };
			})
		: null;

	const cacheKeys = compounds
		? [...new Set([...variantKeys, ...compounds.flatMap((c) => c.pairs.map((p) => p[0]))])]
		: variantKeys;
	const singleKey = cacheKeys.length === 1 ? cacheKeys[0] : null;
	const cache = new Map<unknown, string>();

	return (props) => {
		const p = props as Record<string, unknown> | undefined;
		let cacheKey: unknown;
		if (singleKey !== null) {
			const raw = p?.[singleKey];
			cacheKey = raw === undefined ? defaultVariants?.[singleKey] : raw;
		} else {
			let key = '';
			for (let i = 0; i < cacheKeys.length; i++) {
				const k = cacheKeys[i];
				const raw = p?.[k];
				const v = raw === undefined ? defaultVariants?.[k] : raw;
				if (i > 0) key += '\0';
				if (v === undefined) key += 'u';
				else if (v === null) key += 'x';
				else if (typeof v === 'boolean') key += v ? 'b1' : 'b0';
				else if (typeof v === 'number') key += `n${v}`;
				else key += `s${v}`;
			}
			cacheKey = key;
		}

		let merged = cache.get(cacheKey);
		if (merged === undefined) {
			const parts: ClassValue[] = [base];
			for (let i = 0; i < variantKeys.length; i++) {
				const k = variantKeys[i];
				const vk = (falsyToString(p?.[k]) || falsyToString(defaultVariants?.[k])) as string;
				const cls = variants[k][vk];
				if (cls) parts.push(cls);
			}
			if (compounds) {
				for (let i = 0; i < compounds.length; i++) {
					const cv = compounds[i];
					let matched = true;
					for (let j = 0; j < cv.pairs.length; j++) {
						const [ck, csel, isArr] = cv.pairs[j];
						const raw = p?.[ck];
						const actual = raw !== undefined ? raw : defaultVariants?.[ck];
						if (isArr ? !(csel as unknown[]).includes(actual) : actual !== csel) {
							matched = false;
							break;
						}
					}
					if (matched) {
						if (cv.c) parts.push(cv.c);
						if (cv.cn) parts.push(cv.cn);
					}
				}
			}
			merged = cx(parts);
			if (cache.size < 512) cache.set(cacheKey, merged);
		}

		return props?.class || props?.className ? cx(merged, props.class, props.className) : merged;
	};
};

export const compose: Compose =
	(...components) =>
	(props) => {
		let propsWithoutClass: Record<string, unknown> | undefined;
		if (props) {
			propsWithoutClass = {};
			for (const key in props) {
				if (key !== 'class' && key !== 'className') {
					propsWithoutClass[key] = (props as Record<string, unknown>)[key];
				}
			}
		}
		return cx(
			components.map((component) => component(propsWithoutClass)),
			props?.class,
			props?.className
		);
	};
