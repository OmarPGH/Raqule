import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { getGatherableChanges } from '../../src/diff/getGatherableChanges.js';
import { configurationDefault } from '../../src/shared/constants.js';
import { baseFlags, removeTempProject } from '../support/tempProject.js';
import { createTempRepo, writeFiles } from '../support/tempRepo.js';

describe('getGatherableChanges', () => {
	let repoDir;

	afterEach(() => removeTempProject(repoDir));

	async function changedPathsOf(files, flags = {}) {
		repoDir = await createTempRepo({ 'keep.js': '' });
		writeFiles(repoDir, files);
		const changes = await getGatherableChanges(repoDir, { ...baseFlags, ...flags }, configurationDefault);

		return changes.map(({ relativePath }) => relativePath);
	}

	it('skips changes that match the default ignore list', async () => {
		const paths = await changedPathsOf({ 'a.js': '', 'node_modules/lib.js': '', '.env': '' });

		assert.deepEqual(paths, ['a.js']);
	});

	it('skips changes matched by -e', async () => {
		const paths = await changedPathsOf({ 'a.js': '', 'b.js': '' }, { exclude: ['b.js'] });

		assert.deepEqual(paths, ['a.js']);
	});

	it('keeps a content-excluded file in the list of changes', async () => {
		const paths = await changedPathsOf({ 'a.js': '' }, { contentExclude: ['a.js'] });

		assert.deepEqual(paths, ['a.js']);
	});

	it('skips changes deeper than -d', async () => {
		const paths = await changedPathsOf({ 'a.js': '', 'src/deep.js': '' }, { depth: 1 });

		assert.deepEqual(paths, ['a.js']);
	});
});
