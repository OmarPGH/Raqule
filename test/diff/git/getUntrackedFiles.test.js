import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { getUntrackedFiles } from '../../../src/diff/git/getUntrackedFiles.js';

function fakeGit({ prefix = '', notAdded = [] }) {
	const revparse = mock.fn(async () => prefix);
	const status = mock.fn(async () => ({ not_added: notAdded }));

	return { git: { revparse, status }, revparse, status };
}

describe('getUntrackedFiles', () => {
	it('returns every untracked file marked as untracked', async () => {
		const { git } = fakeGit({ notAdded: ['a.js', 'src/b.js'] });

		const files = await getUntrackedFiles(git);

		assert.deepEqual(files, [
			{ relativePath: 'a.js', status: 'untracked' },
			{ relativePath: 'src/b.js', status: 'untracked' },
		]);
	});

	it('removes the folder of the project inside the repository from every path', async () => {
		const { git } = fakeGit({ prefix: 'packages/app/', notAdded: ['packages/app/src/a.js'] });

		const files = await getUntrackedFiles(git);

		assert.deepEqual(files, [{ relativePath: 'src/a.js', status: 'untracked' }]);
	});

	it('skips entries that end with a slash such as nested repositories', async () => {
		const { git } = fakeGit({ notAdded: ['inner/', 'a.js'] });

		const files = await getUntrackedFiles(git);

		assert.deepEqual(files, [{ relativePath: 'a.js', status: 'untracked' }]);
	});

	it('returns an empty list when there are no untracked files', async () => {
		const { git } = fakeGit({});

		const files = await getUntrackedFiles(git);

		assert.deepEqual(files, []);
	});

	it('asks git for the folder prefix and for every untracked file of the current folder', async () => {
		const { git, revparse, status } = fakeGit({});

		await getUntrackedFiles(git);

		assert.deepEqual(revparse.mock.calls[0].arguments, [['--show-prefix']]);
		assert.deepEqual(status.mock.calls[0].arguments, [['-uall', '--', '.']]);
	});
});
