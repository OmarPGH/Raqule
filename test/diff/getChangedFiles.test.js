import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { simpleGit } from 'simple-git';
import { getChangedFiles } from '../../src/diff/getChangedFiles.js';
import { createTempProject, removeTempProject } from '../support/tempProject.js';
import { createTempRepo, writeFiles } from '../support/tempRepo.js';

describe('getChangedFiles', () => {
	let repoDir;

	afterEach(() => removeTempProject(repoDir));

	it('returns an empty list when nothing changed since the last commit', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one' });

		const changes = await getChangedFiles(repoDir);

		assert.deepEqual(changes, []);
	});

	it('reports an edited file as modified', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one' });
		writeFiles(repoDir, { 'a.js': 'two' });

		const changes = await getChangedFiles(repoDir);

		assert.deepEqual(changes, [{ relativePath: 'a.js', status: 'modified' }]);
	});

	it('reports a removed file as deleted', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one' });
		fs.rmSync(path.join(repoDir, 'a.js'));

		const changes = await getChangedFiles(repoDir);

		assert.deepEqual(changes, [{ relativePath: 'a.js', status: 'deleted' }]);
	});

	it('reports a new staged file as added', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one' });
		writeFiles(repoDir, { 'b.js': 'new' });
		await simpleGit(repoDir).add('b.js');

		const changes = await getChangedFiles(repoDir);

		assert.deepEqual(changes, [{ relativePath: 'b.js', status: 'added' }]);
	});

	it('reports every file of a new folder as untracked, keeping non-English names readable', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one' });
		writeFiles(repoDir, { 'new/ملف جديد.js': 'new' });

		const changes = await getChangedFiles(repoDir);

		assert.deepEqual(changes, [{ relativePath: 'new/ملف جديد.js', status: 'untracked' }]);
	});

	it('returns paths relative to the given folder and skips changes outside it', async () => {
		repoDir = await createTempRepo({ 'root.js': 'one', 'src/a.js': 'one' });
		writeFiles(repoDir, { 'root.js': 'two', 'src/a.js': 'two', 'src/b.js': 'new' });

		const changes = await getChangedFiles(path.join(repoDir, 'src'));

		assert.deepEqual(changes, [
			{ relativePath: 'a.js', status: 'modified' },
			{ relativePath: 'b.js', status: 'untracked' },
		]);
	});

	it('reports a file removed from tracking but kept on disk once, as deleted', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one' });
		await simpleGit(repoDir).rm(['--cached', 'a.js']);

		const changes = await getChangedFiles(repoDir);

		assert.deepEqual(changes, [{ relativePath: 'a.js', status: 'deleted' }]);
	});

	it('skips an untracked repository nested inside the project', async () => {
		repoDir = await createTempRepo({ 'a.js': 'one' });
		writeFiles(repoDir, { 'inner/b.js': 'new' });
		await simpleGit(path.join(repoDir, 'inner')).init();

		const changes = await getChangedFiles(repoDir);

		assert.deepEqual(changes, []);
	});

	it('fails with a clear message when the folder is not a Git repository', async () => {
		repoDir = createTempProject({ 'a.js': 'one' });

		await assert.rejects(getChangedFiles(repoDir), /Git repository with at least one commit/);
	});

	it('fails with a clear message when the repository has no commit yet', async () => {
		repoDir = createTempProject({ 'a.js': 'one' });
		await simpleGit(repoDir).init();

		await assert.rejects(getChangedFiles(repoDir), /Git repository with at least one commit/);
	});
});
