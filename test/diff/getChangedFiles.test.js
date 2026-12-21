import { describe, it, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { simpleGit } from 'simple-git';
import { getChangedFiles } from '../../src/diff/getChangedFiles.js';
import { createTempProject, removeTempProject } from '../support/tempProject.js';
import { createTempRepo, writeFiles } from '../support/tempRepo.js';

describe('getChangedFiles', () => {
	const extraDirs = [];
	let repoDir;
	let changes;

	before(async () => {
		repoDir = await createTempRepo({
			'modified.js': 'one',
			'deleted.js': 'one',
			'unstaged.js': 'one',
			'unchanged.js': 'one',
			'src/inside.js': 'one',
		});
		writeFiles(repoDir, {
			'modified.js': 'two',
			'added.js': 'new',
			'src/inside.js': 'two',
			'src/outside-new.js': 'new',
			'new-folder/ملف جديد.js': 'new',
			'nested/inner.js': 'new',
		});
		fs.rmSync(path.join(repoDir, 'deleted.js'));
		await simpleGit(repoDir).add('added.js');
		await simpleGit(repoDir).rm(['--cached', 'unstaged.js']);
		await simpleGit(path.join(repoDir, 'nested')).init();

		changes = await getChangedFiles(repoDir);
	});

	after(() => removeTempProject(repoDir));

	afterEach(() => extraDirs.splice(0).forEach(removeTempProject));

	function changesOf(relativePath) {
		return changes.filter((change) => change.relativePath === relativePath);
	}

	it('reports an edited file as modified', () => {
		assert.deepEqual(changesOf('modified.js'), [{ relativePath: 'modified.js', status: 'modified' }]);
	});

	it('reports a removed file as deleted', () => {
		assert.deepEqual(changesOf('deleted.js'), [{ relativePath: 'deleted.js', status: 'deleted' }]);
	});

	it('reports a new staged file as added', () => {
		assert.deepEqual(changesOf('added.js'), [{ relativePath: 'added.js', status: 'added' }]);
	});

	it('reports every file of a new folder as untracked, keeping non-English names readable', () => {
		assert.deepEqual(changesOf('new-folder/ملف جديد.js'), [{ relativePath: 'new-folder/ملف جديد.js', status: 'untracked' }]);
	});

	it('reports a file removed from tracking but kept on disk once, as deleted', () => {
		assert.deepEqual(changesOf('unstaged.js'), [{ relativePath: 'unstaged.js', status: 'deleted' }]);
	});

	it('skips an untracked repository nested inside the project', () => {
		assert.deepEqual(changes.filter(({ relativePath }) => relativePath.startsWith('nested')), []);
	});

	it('does not report a file that did not change', () => {
		assert.deepEqual(changesOf('unchanged.js'), []);
	});

	it('returns paths relative to the given folder and skips changes outside it', async () => {
		const insideChanges = await getChangedFiles(path.join(repoDir, 'src'));

		assert.deepEqual(insideChanges, [
			{ relativePath: 'inside.js', status: 'modified' },
			{ relativePath: 'outside-new.js', status: 'untracked' },
		]);
	});

	it('returns an empty list when nothing changed since the last commit', async () => {
		const cleanRepoDir = await createTempRepo({ 'a.js': 'one' });
		extraDirs.push(cleanRepoDir);

		const cleanChanges = await getChangedFiles(cleanRepoDir);

		assert.deepEqual(cleanChanges, []);
	});

	it('fails with a clear message when the folder is not a Git repository', async () => {
		const plainDir = createTempProject({ 'a.js': 'one' });
		extraDirs.push(plainDir);

		await assert.rejects(getChangedFiles(plainDir), /Git repository with at least one commit/);
	});
});
