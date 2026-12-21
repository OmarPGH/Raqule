import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { runBin } from '../support/runBin.js';
import { createTempProject, removeTempProject } from '../support/tempProject.js';

const cliUrl = new URL('../../bin/cli.js', import.meta.url);
const packageJson = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const project = { 'index.js': 'let x = 1;' };

describe('bin/cli.js', () => {
	let projectDir;
	let failed;

	before(async () => {
		projectDir = createTempProject(project);
		failed = await runBin(['-n', '--dp', 'does-not-exist'], projectDir);
	});

	after(() => removeTempProject(projectDir));

	it('starts with a node shebang so it can run as a command', () => {
		const firstLine = fs.readFileSync(cliUrl, 'utf8').split('\n')[0];

		assert.equal(firstLine, '#!/usr/bin/env node');
	});

	it('is the file the rql command points to in package.json', () => {
		assert.equal(packageJson.bin.rql, './bin/cli.js');
	});

	it('runs main with the arguments of the process, exits with code 1 and prints the error message on stderr when the run fails', () => {
		assert.equal(failed.status, 1);
		assert.match(failed.stderr, /Directory not found/);
	});

	it('prints only the error message without a stack trace when the run fails', () => {
		assert.doesNotMatch(failed.stderr, /\n\s+at /);
	});

	it('writes nothing to stdout about success when the run fails', () => {
		assert.doesNotMatch(failed.stdout, /You'll find/);
	});
});
