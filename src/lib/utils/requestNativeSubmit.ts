type FormAssociatedElement = Element & { form: HTMLFormElement | null };

export const getNativeForm = (element: Element | null | undefined): HTMLFormElement | null => {
	if (!element) return null;
	if (element.localName === 'form') return element as HTMLFormElement;
	if ('form' in element) {
		const f = (element as FormAssociatedElement).form;
		if (f || element.hasAttribute('form')) return f;
	}
	return element.closest('form');
};

export const getDefaultSubmitter = (
	form: HTMLFormElement | null
): HTMLButtonElement | HTMLInputElement | null => {
	if (!form) return null;
	for (const el of Array.from(form.elements)) {
		if (
			(el.localName === 'button' || el.localName === 'input') &&
			(el as HTMLButtonElement | HTMLInputElement).type === 'submit'
		) {
			return el as HTMLButtonElement | HTMLInputElement;
		}
	}
	return null;
};

export const requestNativeSubmit = (element: Element | null | undefined): boolean => {
	const submitter = getDefaultSubmitter(getNativeForm(element));
	if (!submitter || submitter.matches(':disabled')) return false;
	submitter.click();
	return true;
};
