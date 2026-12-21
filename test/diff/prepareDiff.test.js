import { describe, it, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { simpleGit } from 'simple-git';
import { prepareDiff } from '../../src/diff/prepareDiff.js';
import { gather } from '../../src/core/gather.js';
import { binaryPlaceholder, configurationDefault } from '../../src/shared/constants.js';
import { baseFlags, removeTempProject } from '../support/tempProject.js';
import { createTempRepo, writeFiles } from '../support/tempRepo.js';

const modes = ['full', 'short', 'lines'];

describe('prepareDiff', () => {
	const results = {};
	const extraDirs = [];
	let repoDir;

	function runDiff(dirPath, mode, flags = {}) {
		const askAbout = { diffMode: async () => mode };

		return prepareDiff(dirPath, { ...baseFlags, ...flags }, configurationDefault, askAbout);
	}

	before(async () => {
		repoDir = await createTempRepo({
			'a.js': 'one',
			'same.js': 'one',
			'old.js': 'one',
			'unstaged.js': 'one',
			'lines.js': 'one\n',
			'data.dat': 'a\0b',
		});
		writeFiles(repoDir, {
			'a.js': 'two',
			'lines.js': 'two\n',
			'data.dat': 'a\0c',
			'new.js': 'first\nsecond\n',
			'file.dat': Buffer.from([0, 1, 255, 10]),
			'notes.dat': 'plain text\n',
			'empty.js': '',
		});
		fs.rmSync(path.join(repoDir, 'old.js'));
		await simpleGit(repoDir).rm(['--cached', 'unstaged.js']);

		for (const mode of modes) {
			const diff = await runDiff(repoDir, mode);
			const filesTree = await gather(repoDir, baseFlags, configurationDefault, repoDir, diff.onlyPaths);

			results[mode] = { diff, files: await diff.shapeFiles(filesTree) };
		}
	});

	after(() => removeTempProject(repoDir));

	afterEach(() => extraDirs.splice(0).forEach(removeTempProject));

	it('returns null when nothing changed', async () => {
		const cleanRepoDir = await createTempRepo({ 'a.js': 'one' });
		extraDirs.push(cleanRepoDir);

		const diff = await runDiff(cleanRepoDir, 'full');

		assert.equal(diff, null);
	});

	it('shows the unchanged files in the tree of the full mode', () => {
		assert.match(results.full.diff.treeStr, /same\.js/);
	});

	it('leaves the unchanged files out of the tree of the short mode', () => {
		assert.doesNotMatch(results.short.diff.treeStr, /same\.js/);
	});

	it('shows only the changes tree with -t without asking for a mode', async () => {
		const askAbout = { diffMode: () => assert.fail('the mode must not be asked') };

		const { treeStr } = await prepareDiff(repoDir, { ...baseFlags, tree: true }, configurationDefault, askAbout);

		assert.equal(treeStr, [
			path.basename(repoDir),
			'├── a.js',
			'├── data.dat',
			'├── empty.js',
			'├── file.dat',
			'├── lines.js',
			'├── new.js',
			'├── notes.dat',
			'├── old.js (deleted)',
			'└── unstaged.js (deleted)',
			'',
		].join('\n'));
	});

	it('summarizes every change with its status', () => {
		const { summary } = results.short.diff;

		assert.match(summary, /- modified: a\.js/);
		assert.match(summary, /- deleted: old\.js/);
		assert.match(summary, /- untracked: new\.js/);
	});

	for (const mode of modes) {
		it(`gathers only the files that exist and changed in the ${mode} mode`, () => {
			const gathered = Object.keys(results[mode].files).sort();

			assert.deepEqual(gathered, ['a.js', 'data.dat', 'empty.js', 'file.dat', 'lines.js', 'new.js', 'notes.dat']);
		});
	}

	it('marks each gathered file with its status', () => {
		const { files } = results.short;

		assert.deepEqual(
			[files['a.js'].status, files['new.js'].status],
			['modified', 'untracked'],
		);
		assert.equal(files['a.js'].content, 'two');
	});

	it('does not gather the content of a file removed from tracking but kept on disk', () => {
		assert.equal(results.short.files['unstaged.js'], undefined);
	});

	it('replaces the content with the added and removed lines in the lines mode', () => {
		const { files } = results.lines;

		assert.equal(files['lines.js'].content, '@@ -1 +1 @@\n-one\n+two');
		assert.equal(files['lines.js'].extension, 'diff');
	});

	it('prefixes every line of an untracked file with + in the lines mode', () => {
		assert.equal(results.lines.files['new.js'].content, '+first\n+second');
	});

	it('shows a placeholder for a changed binary file with an unlisted extension in the lines mode', () => {
		assert.equal(results.lines.files['data.dat'].content, binaryPlaceholder);
	});

	for (const mode of modes) {
		it(`shows a placeholder for an untracked binary file with an unlisted extension in the ${mode} mode`, () => {
			assert.equal(results[mode].files['file.dat'].content, binaryPlaceholder);
		});
	}

	it('keeps an empty untracked file empty in the lines mode', () => {
		assert.equal(results.lines.files['empty.js'].content, '');
	});

	it('keeps the lines of an untracked text file with an unlisted extension in the lines mode', () => {
		assert.equal(results.lines.files['notes.dat'].content, '+plain text');
	});
});
