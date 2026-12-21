import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { getFileLines } from '../../../src/diff/git/getFileLines.js';
import { binaryPlaceholder, diffContextLines } from '../../../src/shared/constants.js';

function fakeGit(output) {
	const diff = mock.fn(async () => output);

	return { git: { diff }, diff };
}

describe('getFileLines', () => {
	it('returns the changed lines starting from the first hunk header', async () => {
		const header = 'diff --git a/a.js b/a.js\nindex 1..2 100644\n--- a/a.js\n+++ b/a.js\n';
		const { git } = fakeGit(`${header}@@ -1 +1 @@\n-one\n+two\n`);

		const lines = await getFileLines(git, 'a.js');

		assert.equal(lines, '@@ -1 +1 @@\n-one\n+two');
	});

	it('keeps every hunk when the file changed in several places', async () => {
		const { git } = fakeGit('diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -1 +1 @@\n-one\n+two\n@@ -9 +9 @@\n-nine\n+ten\n');

		const lines = await getFileLines(git, 'a.js');

		assert.equal(lines, '@@ -1 +1 @@\n-one\n+two\n@@ -9 +9 @@\n-nine\n+ten');
	});

	it('returns the binary placeholder when git says the binary files differ', async () => {
		const { git } = fakeGit('diff --git a/data.dat b/data.dat\nBinary files a/data.dat and b/data.dat differ\n');

		const lines = await getFileLines(git, 'data.dat');

		assert.equal(lines, binaryPlaceholder);
	});

	it('returns an empty string when git has no difference to show', async () => {
		const { git } = fakeGit('');

		const lines = await getFileLines(git, 'a.js');

		assert.equal(lines, '');
	});

	it('asks git for a plain diff of exactly the given path against HEAD', async () => {
		const { git, diff } = fakeGit('');

		await getFileLines(git, 'src/[a] b.js');

		assert.deepEqual(diff.mock.calls[0].arguments, [[
			`--unified=${diffContextLines}`,
			'--no-color',
			'--no-ext-diff',
			'--no-textconv',
			'--relative',
			'HEAD',
			'--',
			':(literal)src/[a] b.js',
		]]);
	});
});
