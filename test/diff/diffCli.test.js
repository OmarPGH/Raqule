import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runMain } from '../support/runMain.js';
import { removeTempProject } from '../support/tempProject.js';
import { createTempRepo, writeFiles } from '../support/tempRepo.js';

describe('rql --diff', () => {
	let repoDir;

	before(async () => {
		repoDir = await createTempRepo({ 'a.js': 'one', 'same.js': 'untouched' });
	});

	after(() => removeTempProject(repoDir));

	it('says there are no changes and writes no output file in a clean repository', async () => {
		const run = await runMain(['--diff', '-n'], repoDir);

		assert.match(run.stdout, /No changes since the last commit/);
		assert.equal(fs.existsSync(path.join(repoDir, 'raqule-output.md')), false);
	});

	it('prints the summary and only the changed files', async () => {
		writeFiles(repoDir, { 'a.js': 'two' });

		const run = await runMain(['--df', 'short', '-n', '-p', '-s'], repoDir);

		assert.match(run.stdout, /- modified: a\.js/);
		assert.match(run.stdout, /a\.js \(modified\) Content :/);
		assert.doesNotMatch(run.stdout, /same\.js/);
	});

	it('rejects an unknown mode and lists the allowed ones', async () => {
		const run = await runMain(['--diff', 'banana', '-n'], repoDir);

		assert.equal(run.status, 1);
		assert.match(run.stderr, /Allowed choices are full, short, lines/);
	});

	describe('--tree-exclude', () => {
		let treeRepoDir;

		before(async () => {
			treeRepoDir = await createTempRepo({ 'lib/index.ts': 'one', 'lib/interactive/index.ts': 'one', 'test.ts': 'one' });
			writeFiles(treeRepoDir, { 'lib/index.ts': 'two', 'lib/interactive/index.ts': 'two', 'lib/interactive/constants.ts': 'new', 'test.ts': 'two' });
		});

		after(() => removeTempProject(treeRepoDir));

		for (const mode of ['full', 'short', 'lines']) {
			it(`empties the excluded folder in the tree in ${mode} mode`, async () => {
				const run = await runMain(['--df', mode, '-n', '-p', '-s', '--tree-exclude', 'lib/interactive/**'], treeRepoDir);
				const tree = run.stdout.match(/Project Tree:\s*```\n([\s\S]*?)```/)[1];

				assert.match(tree, /interactive\//);
				assert.doesNotMatch(tree, /constants\.ts/);
				assert.equal(tree.match(/index\.ts/g)?.length ?? 0, 1);
			});

			it(`still shows the excluded files in the content section in ${mode} mode`, async () => {
				const run = await runMain(['--df', mode, '-n', '-p', '-s', '--tree-exclude', 'lib/interactive/**'], treeRepoDir);

				assert.match(run.stdout, /lib\/interactive\/constants\.ts \(untracked\) Content :/);
			});
		}
	});
});
