export type InputModality = 'touch' | 'pointer' | 'keyboard';

const modalities = new WeakMap<Document, InputModality>();

export const inputModality = (doc: Document): InputModality => {
	if (!modalities.has(doc)) {
		modalities.set(doc, 'keyboard');
		const opts = { capture: true, passive: true };
		doc.addEventListener(
			'pointerdown',
			(e) => modalities.set(doc, e.pointerType === 'touch' ? 'touch' : 'pointer'),
			opts
		);
		doc.addEventListener('keydown', () => modalities.set(doc, 'keyboard'), opts);
	}
	return modalities.get(doc) ?? 'keyboard';
};
