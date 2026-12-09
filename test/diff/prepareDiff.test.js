import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { simpleGit } from 'simple-git';
import { prepareDiff } from '../../src/diff/prepareDiff.js';
import { gather } from '../../src/core/gather.js';
import { configurationDefault } from '../../src/shared/constants.js';
import { baseFlags, removeTempProject } from '../support/tempProject.js';
import { createTempRepo, writeFiles } from '../support/tempRepo.js';

describe('prepareDiff', () => {
	let repoDir;

	afterEach(() => removeTempProject(repoDir));

	function runDiff(mode, flags = {}) {
		const askAbout = { diffMode: async () => mode };

		return prepareDiff(repoDir, { ...baseFlags, ...flags }, configurationDefault, askAbout);
	}

	async function gatherDiff(mode) {
		const diff = await runDiff(mode);
		const filesTree = await gather(repoDir, baseFlags, configurationDefault, repoDir, diff.onlyPaths);

		return diff.shapeFiles(filesTree);
	}

	it('returns null when nothing changed', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one' });

		const diff = await runDiff('full');

		assert.equal(diff, null);
	});

	it('shows the unchanged files in the tree of the full mode', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one', 'same.js': 'one' });
		writeFiles(repoDir, { 'a.js': 'two' });

		const { treeStr } = await runDiff('full');

		assert.match(treeStr, /same\.js/);
	});

	it('leaves the unchanged files out of the tree of the short mode', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one', 'same.js': 'one' });
		writeFiles(repoDir, { 'a.js': 'two' });

		const { treeStr } = await runDiff('short');

		assert.doesNotMatch(treeStr, /same\.js/);
	});

	it('shows only the changes tree with -t without asking for a mode', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one', 'same.js': 'one' });
		writeFiles(repoDir, { 'a.js': 'two' });
		const askAbout = { diffMode: () => assert.fail('the mode must not be asked') };

		const { treeStr } = await prepareDiff(repoDir, { ...baseFlags, tree: true }, configurationDefault, askAbout);

		assert.equal(treeStr, `${path.basename(repoDir)}\n└── a.js\n`);
	});

	it('summarizes every change with its status', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one', 'old.js': 'one' });
		writeFiles(repoDir, { 'a.js': 'two' });
		fs.rmSync(path.join(repoDir, 'old.js'));

		const { summary } = await runDiff('short');

		assert.match(summary, /- modified: a\.js\n- deleted: old\.js/);
	});

	it('gathers only the changed files and marks each with its status', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one', 'same.js': 'one' });
		writeFiles(repoDir, { 'a.js': 'two' });

		const files = await gatherDiff('short');

		assert.deepEqual(Object.keys(files), ['a.js']);
		assert.equal(files['a.js'].status, 'modified');
		assert.equal(files['a.js'].content, 'two');
	});

	it('does not gather the content of a file removed from tracking but kept on disk', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one' });
		await simpleGit(repoDir).rm(['--cached', 'a.js']);

		const files = await gatherDiff('short');

		assert.deepEqual(files, {});
	});

	it('replaces the content with the added and removed lines in the lines mode', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one\n' });
		writeFiles(repoDir, { 'a.js': 'two\n' });

		const files = await gatherDiff('lines');

		assert.equal(files['a.js'].content, '@@ -1 +1 @@\n-one\n+two');
		assert.equal(files['a.js'].extension, 'diff');
	});

	it('prefixes every line of an untracked file with + in the lines mode', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one' });
		writeFiles(repoDir, { 'new.js': 'first\nsecond\n' });

		const files = await gatherDiff('lines');

		assert.equal(files['new.js'].content, '+first\n+second');
	});

	it('shows a placeholder for a changed binary file with an unlisted extension in the lines mode', async () => {
		repoDir = await createTempRepo({ 'data.dat': 'a\0b' });
		writeFiles(repoDir, { 'data.dat': 'a\0c' });

		const files = await gatherDiff('lines');

		assert.equal(files['data.dat'].content, '[Binary file skipped]');
	});

	for (const mode of ['full', 'short', 'lines']) {
		it(`shows a placeholder for an untracked binary file with an unlisted extension in the ${mode} mode`, async () => {
			repoDir = await createTempRepo({ 'a.js': 'one' });
			writeFiles(repoDir, { 'file.dat': Buffer.from([0, 1, 255, 10]) });

			const files = await gatherDiff(mode);

			assert.equal(files['file.dat'].content, '[Binary file skipped]');
		});
	}

	it('keeps the lines of an untracked text file with an unlisted extension in the lines mode', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one' });
		writeFiles(repoDir, { 'notes.dat': 'plain text\n' });

		const files = await gatherDiff('lines');

		assert.equal(files['notes.dat'].content, '+plain text');
	});
});
