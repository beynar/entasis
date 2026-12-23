import { describe, expect, test } from 'vitest';
import { describeFormat, getFileFormat } from './fileFormat.formats.js';

describe('getFileFormat', () => {
	test('reads the extension, whatever its case', () => {
		expect(getFileFormat('budget.xlsx')).toEqual({ format: 'xlsx', kind: 'spreadsheet' });
		expect(getFileFormat({ name: 'PHOTO.JPG' })).toEqual({ format: 'jpg', kind: 'image' });
		expect(getFileFormat('backup.tar.gz')).toEqual({ format: 'gz', kind: 'archive' });
		expect(getFileFormat('old.7z')).toEqual({ format: '7z', kind: 'archive' });
		expect(getFileFormat('.env')).toEqual({ format: 'env', kind: 'code' });
	});

	test('the type answers when the name says nothing', () => {
		expect(getFileFormat({ name: 'scan', type: 'application/pdf' })).toEqual({
			format: 'pdf',
			kind: 'pdf'
		});
		expect(
			getFileFormat({
				type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
			})
		).toEqual({ format: 'docx', kind: 'document' });
		expect(getFileFormat({ type: 'text/plain; charset=utf-8' })).toEqual({
			format: 'txt',
			kind: 'text'
		});
		expect(getFileFormat({ type: 'image/png' })).toEqual({ format: 'png', kind: 'image' });
		expect(getFileFormat({ type: 'audio/x-unheard-of' })).toEqual({
			format: undefined,
			kind: 'audio'
		});
	});

	test('a known extension wins over the type, an unknown one keeps its letters', () => {
		// Browsers give a CSV the type of Excel on Windows.
		expect(getFileFormat({ name: 'rows.csv', type: 'application/vnd.ms-excel' })).toEqual({
			format: 'csv',
			kind: 'spreadsheet'
		});
		expect(getFileFormat({ name: 'photo.xyz', type: 'image/jpeg' })).toEqual({
			format: 'xyz',
			kind: 'image'
		});
	});

	test('what is not an extension is not printed', () => {
		const nothing = { format: undefined, kind: 'other' };
		expect(getFileFormat('README')).toEqual(nothing);
		expect(getFileFormat('Contract v1.2')).toEqual(nothing);
		expect(getFileFormat('Mr. Smith')).toEqual({ format: undefined, kind: 'other' });
		expect(getFileFormat('trailing.')).toEqual(nothing);
		expect(getFileFormat('')).toEqual(nothing);
		expect(getFileFormat({})).toEqual(nothing);
	});

	test('a name from an object prototype is an unknown format', () => {
		expect(getFileFormat('a.constructor')).toEqual({ format: 'constructor', kind: 'other' });
		expect(getFileFormat({ type: 'constructor/x' })).toEqual({ format: undefined, kind: 'other' });
	});
});

test('a format given by hand may carry its dot and capitals', () => {
	expect(describeFormat('.PDF')).toEqual({ format: 'pdf', kind: 'pdf' });
	expect(describeFormat(' Acme ')).toEqual({ format: 'acme', kind: 'other' });
	expect(describeFormat('.')).toEqual({ format: undefined, kind: 'other' });
});
