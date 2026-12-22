type SearchEvent = Event & { currentTarget: HTMLInputElement };

/** The input displays the IME's draft. Searches and callbacks see only committed text. */
export function createSearchInput(read: () => string, write: (text: string) => void) {
	let draft = $state<string>();
	return {
		get composing() {
			return draft !== undefined;
		},
		read: () => draft ?? read(),
		write: (text: string) => {
			if (draft !== undefined) draft = text;
			else if (text !== read()) write(text);
		},
		start: (event: SearchEvent) => {
			draft = event.currentTarget.value;
		},
		end: (event: SearchEvent) => {
			if (draft === undefined) return;
			draft = undefined;
			const text = event.currentTarget.value;
			if (text !== read()) write(text);
		}
	};
}
