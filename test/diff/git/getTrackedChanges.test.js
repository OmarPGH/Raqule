import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { getTrackedChanges } from '../../../src/diff/git/getTrackedChanges.js';

function fakeGit(files) {
	const diffSummary = mock.fn(async () => ({ files }));

	return { git: { diffSummary }, diffSummary };
}

describe('getTrackedChanges', () => {
	it('maps the git status letters to added, modified and deleted', async () => {
		const { git } = fakeGit([
			{ file: 'a.js', status: 'A' },
			{ file: 'b.js', status: 'M' },
			{ file: 'c.js', status: 'D' },
		]);

		const changes = await getTrackedChanges(git);

		assert.deepEqual(changes, [
			{ relativePath: 'a.js', status: 'added' },
			{ relativePath: 'b.js', status: 'modified' },
			{ relativePath: 'c.js', status: 'deleted' },
		]);
	});

	it('treats a status letter it does not know as modified', async () => {
		const { git } = fakeGit([{ file: 'link.js', status: 'T' }]);

		const changes = await getTrackedChanges(git);

		assert.deepEqual(changes, [{ relativePath: 'link.js', status: 'modified' }]);
	});

	it('returns an empty list when git reports no changed files', async () => {
		const { git } = fakeGit([]);

		const changes = await getTrackedChanges(git);

		assert.deepEqual(changes, []);
	});

	it('asks git for names and statuses against HEAD, relative to the folder and without renames', async () => {
		const { git, diffSummary } = fakeGit([]);

		await getTrackedChanges(git);

		assert.deepEqual(diffSummary.mock.calls[0].arguments, [['--name-status', '--no-renames', '--relative', 'HEAD']]);
	});
});
