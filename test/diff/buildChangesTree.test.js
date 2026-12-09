import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildChangesTree } from '../../src/diff/buildChangesTree.js';

describe('buildChangesTree', () => {
	it('draws the changed files under their folders and marks only the deleted ones', () => {
		const changes = [
			{ relativePath: 'src/old.js', status: 'deleted' },
			{ relativePath: 'src/main.js', status: 'modified' },
			{ relativePath: 'zed.js', status: 'untracked' },
		];

		const tree = buildChangesTree('/work/demo', changes, {}, {});

		assert.equal(tree, 'demo\n├── src/\n│   ├── main.js\n│   └── old.js (deleted)\n└── zed.js\n');
	});

	describe('tree filtering', () => {
		const changes = [
			{ relativePath: 'lib/index.ts', status: 'modified' },
			{ relativePath: 'lib/interactive/index.ts', status: 'modified' },
			{ relativePath: 'lib/interactive/constants.ts', status: 'untracked' },
			{ relativePath: 'test.ts', status: 'modified' },
		];

		it('keeps an excluded folder in the tree but empties it', () => {
			const tree = buildChangesTree('/work/demo', changes, { treeExclude: ['lib/interactive/**'] }, {});

			assert.equal(tree, 'demo\n├── lib/\n│   ├── index.ts\n│   └── interactive/\n└── test.ts\n');
		});

		it('empties a nested excluded folder matched by name', () => {
			const nested = [{ relativePath: 'a/b/c/deep.js', status: 'modified' }];

			const tree = buildChangesTree('/work/demo', nested, { treeExclude: ['b'] }, {});

			assert.equal(tree, 'demo\n└── a/\n    └── b/\n');
		});

		it('empties an excluded folder that has deleted files', () => {
			const deleted = [{ relativePath: 'lib/interactive/old.ts', status: 'deleted' }];

			const tree = buildChangesTree('/work/demo', deleted, { treeExclude: ['lib/interactive'] }, {});

			assert.equal(tree, 'demo\n└── lib/\n    └── interactive/\n');
		});

		it('brings the files back when treeInclude cancels the exclusion', () => {
			const flags = { treeExclude: ['lib/interactive/**'], treeInclude: ['lib/interactive/**'] };

			const tree = buildChangesTree('/work/demo', changes, flags, {});

			assert.match(tree, /interactive\/\n.*constants\.ts/s);
		});

		it('applies the ignore list from the configuration', () => {
			const tree = buildChangesTree('/work/demo', changes, {}, { ignore: ['lib/interactive'] });

			assert.doesNotMatch(tree, /constants\.ts/);
		});
	});
});
