import { describe, expect, test } from 'vitest';
import { getPasswordStrength } from './passwordStrength.js';

describe('getPasswordStrength', () => {
	test.each([
		'',
		'a',
		'abc123',
		'password',
		'P@ssw0rd!',
		'Passw0rd2024!',
		'Motdepasse2024',
		'Admin1234!',
		'azertyuiop',
		'123456789012345',
		'aaaaaaaaaaaaaaaaaaaa',
		'abababababababababab',
		'abcdefghijklmnop',
		'Summer2024!',
		'a'.repeat(5000)
	])('%s is weak', (password) => {
		expect(getPasswordStrength(password)).toBe('weak');
	});

	test('rewards length before symbols', () => {
		expect(getPasswordStrength('xK9#mQ2$')).toBe('fair');
		expect(getPasswordStrength('vtnqkzpwrlgdm')).toBe('good');
		expect(getPasswordStrength('correct horse battery staple')).toBe('strong');
		expect(getPasswordStrength('v8#Tq2!mZr9&Lp')).toBe('strong');
	});

	test('reads letters of every alphabet', () => {
		expect(getPasswordStrength('птичканаветке')).toBe('strong');
	});

	test('is quick on any text', () => {
		const start = performance.now();
		getPasswordStrength('ab1'.repeat(3000) + 'x');
		getPasswordStrength(
			Array.from({ length: 5000 }, (_, i) => String.fromCharCode(97 + ((i * i) % 26))).join('')
		);
		expect(performance.now() - start).toBeLessThan(100);
	});
});
