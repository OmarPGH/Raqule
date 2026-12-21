import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFlags, flagLabel } from '../../src/input/flags.js';
import { captureProcess } from '../support/captureProcess.js';

function flagsFrom(args) {
	return readFlags(['node', 'rql', ...args]);
}

describe('readFlags', () => {
	describe('defaults', () => {
		it('sets only an unlimited depth when no flag is passed', () => {
			assert.deepEqual(flagsFrom([]), { depth: Infinity });
		});

		it('does not carry flags over from a previous call', () => {
			flagsFrom(['-p', '-d', '2', '-e', 'src']);

			assert.deepEqual(flagsFrom([]), { depth: Infinity });
		});
	});

	describe('boolean flags', () => {
		const booleanFlags = [
			['-a', '--all', 'all'],
			['-c', '--copy', 'copy'],
			['-C', '--create-config', 'createConfig'],
			['-D', '--default', 'default'],
			['-n', '--non-interactive', 'nonInteractive'],
			['-p', '--print', 'print'],
			['-s', '--skip-save', 'skipSave'],
			['-t', '--tree', 'tree'],
			['-T', '--tokens', 'tokens'],
		];

		for (const [shortFlag, longFlag, key] of booleanFlags) {
			it(`sets only ${key} to true for ${shortFlag} and for ${longFlag}`, () => {
				assert.deepEqual(flagsFrom([shortFlag]), { depth: Infinity, [key]: true });
				assert.deepEqual(flagsFrom([longFlag]), { depth: Infinity, [key]: true });
			});
		}
	});

	describe('depth and max', () => {
		it('keeps the text typed after -d without converting it', () => {
			assert.equal(flagsFrom(['-d', 'inf']).depth, 'inf');
			assert.equal(flagsFrom(['-d', '3']).depth, '3');
		});

		it('keeps the text typed after -m without converting it', () => {
			assert.equal(flagsFrom(['-m', '5000']).max, '5000');
		});

		it('leaves invalid values for the validation to reject', () => {
			assert.equal(flagsFrom(['-d', 'abc', '-m', '0']).depth, 'abc');
		});
	});

	describe('value flags', () => {
		const patternFlags = [
			['-e', 'exclude'],
			['--ce', 'contentExclude'],
			['--te', 'treeExclude'],
			['-i', 'include'],
			['--ci', 'contentInclude'],
			['--ti', 'treeInclude'],
		];
		const patternsOf = (key) => [`${key}1`, `${key}2`, `${key}3`];
		const valueFlags = flagsFrom([
			'--dp', './project',
			'-o', './out',
			...patternFlags.flatMap(([flagName, key]) => [flagName, ...patternsOf(key)]),
		]);

		it('reads the directory path from --dp', () => {
			assert.equal(valueFlags.directoryPath, './project');
		});

		it('reads the output folder from -o', () => {
			assert.equal(valueFlags.output, './out');
		});

		for (const [flagName, key] of patternFlags) {
			it(`collects several patterns after ${flagName} into ${key}`, () => {
				assert.deepEqual(valueFlags[key], patternsOf(key));
			});
		}
	});

	describe('diff flag', () => {
		it('sets diff to true when --diff or --df is passed without a mode', () => {
			assert.equal(flagsFrom(['--diff']).diff, true);
			assert.equal(flagsFrom(['--df']).diff, true);
		});

		it('keeps the mode typed after --diff or --df', () => {
			assert.equal(flagsFrom(['--diff', 'short']).diff, 'short');
			assert.equal(flagsFrom(['--df', 'lines']).diff, 'lines');
		});
	});

	describe('conflicting flags', () => {
		it('reads conflicting flags together and leaves rejecting them to the validation', () => {
			const flags = flagsFrom(['-D', '-o', '.', '-t', '--ce', 'x', '-s']);

			assert.deepEqual(
				[flags.default, flags.output, flags.tree, flags.contentExclude, flags.skipSave],
				[true, '.', true, ['x'], true],
			);
		});
	});

	describe('output and unknown flags', () => {
		it('keeps both -n and -D without printing a warning', async () => {
			const result = await captureProcess(() => flagsFrom(['-n', '-D']));

			assert.equal(result.status, 0);
			assert.equal(result.stderr, '');
			assert.deepEqual([result.value.nonInteractive, result.value.default], [true, true]);
		});

		it('rejects an unknown flag', async () => {
			const result = await captureProcess(() => flagsFrom(['--not-a-real-flag']));

			assert.equal(result.status, 1);
			assert.match(result.stderr, /unknown option/);
		});
	});
});

describe('flagLabel', () => {
	for (const [key, expected] of [
		['skipSave', '-s/--skip-save'],
		['nonInteractive', '-n/--non-interactive'],
		['directoryPath', '--dp/--directory-path'],
		['contentExclude', '--ce/--content-exclude'],
		['diff', '--df/--diff'],
		['default', '-D/--default'],
	]) {
		it(`names the ${key} flag as ${expected}`, () => {
			assert.equal(flagLabel(key), expected);
		});
	}
});
