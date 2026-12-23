export type PasswordStrength = 'weak' | 'fair' | 'good' | 'strong';

/** Weakest first. */
export const passwordStrengths = ['weak', 'fair', 'good', 'strong'] as const;

// The bases most guessed passwords are built on, in the languages the interface speaks.
const COMMON =
	/password|passwort|passw|motdepasse|contrasena|senha|qwertz?y?|azerty|asdfg?h?|zxcvb?n?|admin|root|welcome|bienvenue|bonjour|letmein|iloveyou|jetaime|login|master|monkey|dragon|football|baseball|sunshine|princess|soleil|changeme|secret|test|user|abc|(?:19|20)\d\d/g;
const LEET: Record<string, string> = {
	'@': 'a',
	'4': 'a',
	'3': 'e',
	'1': 'i',
	'!': 'i',
	'0': 'o',
	$: 's',
	'5': 's',
	'7': 't'
};

/** The characters a guess has to find: a repeat, a run (`abcd`, `4321`) or a known base is one. */
const guessedCharacters = (password: string) => {
	const plain = password.toLowerCase();
	const words = plain.replace(/[@43!10$57]/g, (char) => LEET[char]);
	// Either reading may hide the base: digits are letters in `p4ssw0rd` and a year in `2024`.
	const shortest = [plain, words]
		.map((text) => text.replace(COMMON, '\0').replace(/(.+?)\1+/gs, '$1'))
		.reduce((a, b) => (b.length < a.length ? b : a));
	let count = 0;
	let lastStep: number | undefined;
	for (let i = 0; i < shortest.length; i++) {
		const step = i > 0 ? shortest.charCodeAt(i) - shortest.charCodeAt(i - 1) : undefined;
		const run =
			step !== undefined && Math.abs(step) === 1 && (lastStep === undefined || step === lastStep);
		if (!run) count++;
		lastStep = run ? step : undefined;
	}
	return count;
};

/**
 * A rough idea of how hard a password is to guess, from its length first and the variety of its
 * characters second; repeats, runs, years and the best known passwords count for almost nothing.
 * It guides the person who types. It does not know leaked passwords, nor the name of the account:
 * check those on the server.
 */
export function getPasswordStrength(password: string): PasswordStrength {
	// Past a hundred characters only a repeat is weak, and a repeat shows well before.
	const text = password.slice(0, 100);
	const pool =
		(/[a-z]/.test(text) ? 26 : 0) +
		(/[A-Z]/.test(text) ? 26 : 0) +
		(/\d/.test(text) ? 10 : 0) +
		(/[ -/:-@[-`{-~]/.test(text) ? 33 : 0) +
		(/[^\0-\x7f]/.test(text) ? 100 : 0);
	const bits = guessedCharacters(text) * Math.log2(pool || 1);
	return bits < 50 ? 'weak' : bits < 60 ? 'fair' : bits < 80 ? 'good' : 'strong';
}
