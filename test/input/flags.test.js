import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { runNode } from '../support/runCli.js';
import { flagLabel } from '../../src/input/flags.js';

const flagsModuleUrl = new URL('../../src/input/flags.js', import.meta.url).href;

// readFlags uses commander's shared program, so each case needs a fresh process.
// The placeholder fills the script slot commander skips when reading argv.
const runnerScript = `
import { readFlags } from ${JSON.stringify(flagsModuleUrl)};
process.argv.splice(1, 0, 'rql');
console.log(JSON.stringify(readFlags(), (key, value) => (value === Infinity ? 'Infinity' : value)));
`;

function runReadFlags(args) {
	return runNode(['--input-type=module', '-e', runnerScript, '--', ...args]);
}

function useFlagsRun(args) {
	const run = {};

	before(() => Object.assign(run, runReadFlags(args)));

	return run;
}

function flagsOf(run) {
	assert.equal(run.status, 0, run.stderr);

	return JSON.parse(run.stdout);
}

function flagsFrom(args) {
	return flagsOf(runReadFlags(args));
}

describe('readFlags', () => {
	const booleanFlags = [
		['-a', '--all', 'all'],
		['-c', '--copy', 'copy'],
		['-C', '--create-config', 'createConfig'],
		['-p', '--print', 'print'],
		['-t', '--tree', 'tree'],
		['-T', '--tokens', 'tokens'],
		['-n', '--non-interactive', 'nonInteractive'],
	];
	// Run `bit` passes the flags whose position (1 to 7) has that binary digit set, so every flag
	// appears in a different combination of the 3 runs and a flag wired to the wrong property shows.
	const booleanRuns = [0, 1, 2].map((bit) => booleanFlags.filter((_, index) => ((index + 1) >> bit) & 1));
	const shortBooleanRuns = booleanRuns.map((flagsInRun) => useFlagsRun(flagsInRun.map(([shortFlag]) => shortFlag)));
	const longBooleanRuns = booleanRuns.map((flagsInRun) => useFlagsRun(flagsInRun.map(([, longFlag]) => longFlag)));

	describe('defaults', () => {
		it('sets only an unlimited depth when no flag is passed', () => {
			assert.deepEqual(flagsFrom([]), { depth: 'Infinity' });
		});
	});

	describe('boolean flags', () => {
		const shortDefault = useFlagsRun(['-D']);
		const longDefault = useFlagsRun(['--default']);

		for (const [shortFlag, longFlag, key] of booleanFlags) {
			it(`sets ${key} to true only when ${shortFlag} or ${longFlag} is passed`, () => {
				booleanRuns.forEach((flagsInRun, index) => {
					const expected = flagsInRun.some(([, , runKey]) => runKey === key) || undefined;

					assert.equal(flagsOf(shortBooleanRuns[index])[key], expected);
					assert.equal(flagsOf(longBooleanRuns[index])[key], expected);
				});
			});
		}

		it('sets only default to true for -D and --default', () => {
			assert.deepEqual(flagsOf(shortDefault), { depth: 'Infinity', default: true });
			assert.deepEqual(flagsOf(longDefault), { depth: 'Infinity', default: true });
		});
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
		const valueFlags = useFlagsRun([
			'--dp', './project',
			'-o', './out',
			...patternFlags.flatMap(([flagName, key]) => [flagName, ...patternsOf(key)]),
		]);

		it('reads the directory path from --dp', () => {
			assert.equal(flagsOf(valueFlags).directoryPath, './project');
		});

		it('reads the output folder from -o', () => {
			assert.equal(flagsOf(valueFlags).output, './out');
		});

		for (const [flagName, key] of patternFlags) {
			it(`collects several patterns after ${flagName} into ${key}`, () => {
				assert.deepEqual(flagsOf(valueFlags)[key], patternsOf(key));
			});
		}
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
		it('keeps both -n and -D without printing a warning', () => {
			const result = runReadFlags(['-n', '-D']);

			assert.equal(result.status, 0);
			assert.equal(result.stderr, '');
			assert.deepEqual(
				[JSON.parse(result.stdout).nonInteractive, JSON.parse(result.stdout).default],
				[true, true],
			);
		});

		it('prints nothing to stderr for valid boolean flags', () => {
			for (const run of [...shortBooleanRuns, ...longBooleanRuns]) {
				assert.equal(run.stderr, '');
			}
		});

		it('rejects an unknown flag', () => {
			const result = runReadFlags(['--not-a-real-flag']);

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
