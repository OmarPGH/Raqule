import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readTextFile } from '../../src/helpers/readTextFile.js';
import { binarySampleBytes } from '../../src/shared/constants.js';
import { createTempProject, removeTempProject } from '../support/tempProject.js';

describe('readTextFile', () => {
	let projectDir;

	afterEach(() => removeTempProject(projectDir));

	function readFileWith(content) {
		projectDir = createTempProject({ 'file.dat': content });

		return readTextFile(path.join(projectDir, 'file.dat'));
	}

	it('returns the content of a plain text file', async () => {
		const result = await readFileWith('let x = 1;\n');

		assert.equal(result, 'let x = 1;\n');
	});

	it('returns an empty string for an empty file', async () => {
		const result = await readFileWith('');

		assert.equal(result, '');
	});

	it('returns UTF-8 text in a non-Latin script unchanged', async () => {
		const result = await readFileWith('مرحبا بيك يا عمور\n');

		assert.equal(result, 'مرحبا بيك يا عمور\n');
	});

	it('returns the whole content of a text file longer than the checked sample', async () => {
		const content = 'a'.repeat(binarySampleBytes * 3);

		const result = await readFileWith(content);

		assert.equal(result, content);
	});

	it('returns null for a file that contains a NUL byte', async () => {
		const result = await readFileWith(Buffer.from([0, 1, 255, 10]));

		assert.equal(result, null);
	});

	it('returns null when the NUL byte is the last byte of the checked sample', async () => {
		const content = Buffer.concat([Buffer.alloc(binarySampleBytes - 1, 'a'), Buffer.from([0])]);

		const result = await readFileWith(content);

		assert.equal(result, null);
	});

	it('returns the content when the NUL byte comes right after the checked sample', async () => {
		const content = Buffer.concat([Buffer.alloc(binarySampleBytes, 'a'), Buffer.from([0])]);

		const result = await readFileWith(content);

		assert.equal(result, content.toString('utf8'));
	});
});
