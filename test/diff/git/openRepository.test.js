import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { simpleGit } from 'simple-git';
import { openRepository } from '../../../src/diff/git/openRepository.js';
import { createTempProject, removeTempProject } from '../../support/tempProject.js';
import { createTempRepo } from '../../support/tempRepo.js';

describe('openRepository', () => {
	let projectDir;
	const originalPath = process.env.PATH;

	afterEach(() => {
		process.env.PATH = originalPath;
		removeTempProject(projectDir);
	});

	it('returns a git client for a repository that has a commit', async () => {
		projectDir = await createTempRepo({ 'a.js': 'one' });

		const git = await openRepository(projectDir);

		assert.ok(await git.revparse(['--verify', 'HEAD']));
	});

	it('fails with a clear message when the folder is not a Git repository', async () => {
		projectDir = createTempProject({ 'a.js': 'one' });

		await assert.rejects(openRepository(projectDir), /Git repository with at least one commit/);
	});

	it('fails with a clear message when the repository has no commit yet', async () => {
		projectDir = createTempProject({ 'a.js': 'one' });
		await simpleGit(projectDir).init();

		await assert.rejects(openRepository(projectDir), /Git repository with at least one commit/);
	});

	it('fails with a clear message when Git is not installed', async () => {
		projectDir = createTempProject({ 'a.js': 'one' });
		process.env.PATH = '';

		await assert.rejects(openRepository(projectDir), /Diff mode needs Git, but it was not found/);
	});
});
