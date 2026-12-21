import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { getGatherableChanges } from '../../src/diff/getGatherableChanges.js';
import { configurationDefault } from '../../src/shared/constants.js';
import { baseFlags, removeTempProject } from '../support/tempProject.js';
import { createTempRepo, writeFiles } from '../support/tempRepo.js';

describe('getGatherableChanges', () => {
	let repoDir;

	before(async () => {
		repoDir = await createTempRepo({ 'keep.js': '' });
		writeFiles(repoDir, { 'a.js': '', 'b.js': '', 'src/deep.js': '', 'node_modules/lib.js': '', '.env': '' });
	});

	after(() => removeTempProject(repoDir));

	async function changedPathsWith(flags = {}) {
		const changes = await getGatherableChanges(repoDir, { ...baseFlags, ...flags }, configurationDefault);

		return changes.map(({ relativePath }) => relativePath);
	}

	it('skips changes that match the default ignore list', async () => {
		const paths = await changedPathsWith();

		assert.deepEqual(paths, ['a.js', 'b.js', 'src/deep.js']);
	});

	it('skips changes matched by -e', async () => {
		const paths = await changedPathsWith({ exclude: ['b.js'] });

		assert.deepEqual(paths, ['a.js', 'src/deep.js']);
	});

	it('keeps a content-excluded file in the list of changes', async () => {
		const paths = await changedPathsWith({ contentExclude: ['a.js'] });

		assert.deepEqual(paths, ['a.js', 'b.js', 'src/deep.js']);
	});

	it('skips changes deeper than -d', async () => {
		const paths = await changedPathsWith({ depth: 1 });

		assert.deepEqual(paths, ['a.js', 'b.js']);
	});

	it('keeps a change of the default ignore list when -a is passed', async () => {
		const paths = await changedPathsWith({ all: true });

		assert.deepEqual(paths, ['.env', 'a.js', 'b.js', 'node_modules/lib.js', 'src/deep.js']);
	});
});
