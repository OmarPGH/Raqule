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

		const tree = buildChangesTree('/work/demo', changes);

		assert.equal(tree, 'demo\n├── src/\n│   ├── main.js\n│   └── old.js (deleted)\n└── zed.js\n');
	});
});
