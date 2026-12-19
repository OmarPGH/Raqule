import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateFlags } from '../../src/validation/flags.js';

const flagLabel = (key) => `[${key}]`;
const validate = (flags) => validateFlags(flags, flagLabel);

describe('validateFlags', () => {
	describe('depth', () => {
		for (const [value, expected] of [
			['1', 1],
			['3', 3],
			[3, 3],
			['infinity', Infinity],
			['INF', Infinity],
			['Max', Infinity],
			['Infinity', Infinity],
			[Infinity, Infinity],
		]) {
			it(`turns depth ${JSON.stringify(value)} into ${expected}`, () => {
				const result = validate({ depth: value });

				assert.equal(result.depth, expected);
			});
		}

		for (const value of ['0', '-1', '1.5', 'abc', '', 0, true, null, [5]]) {
			it(`rejects depth ${JSON.stringify(value)} with an explanation`, () => {
				assert.throws(() => validate({ depth: value }), /Depth must be a whole number of 1 or greater/);
			});
		}

		it('lists the accepted words for no limit in the error message', () => {
			assert.throws(() => validate({ depth: 'abc' }), /"infinity"\/"inf"\/"max"/);
		});

		it('gives the same result when the validated depth is validated again', () => {
			const once = validate({ depth: 'inf' });

			assert.deepEqual(validate(once), once);
		});
	});

	describe('max', () => {
		for (const [value, expected] of [['5000', 5000], [5000, 5000]]) {
			it(`turns max ${JSON.stringify(value)} into ${expected}`, () => {
				const result = validate({ max: value });

				assert.equal(result.max, expected);
			});
		}

		for (const value of ['0', '-5', '2.5', 'abc', '', 0, true, null]) {
			it(`rejects max ${JSON.stringify(value)} with an explanation`, () => {
				assert.throws(() => validate({ max: value }), /Max must be a whole number of 1 or greater/);
			});
		}
	});

	describe('result', () => {
		it('adds no depth or max when they were not given', () => {
			const result = validate({ copy: true });

			assert.deepEqual(result, { copy: true });
		});

		it('keeps every other flag unchanged', () => {
			const flags = { copy: true, exclude: ['a', 'b'], output: './out', depth: '2' };

			const result = validate(flags);

			assert.deepEqual(result, { ...flags, depth: 2 });
		});

		it('returns a new object and leaves the given flags untouched', () => {
			const flags = { depth: '2' };

			const result = validate(flags);

			assert.notEqual(result, flags);
			assert.equal(flags.depth, '2');
		});
	});

	describe('conflicts', () => {
		for (const [name, flags, message] of [
			['-t with --ce', { tree: true, contentExclude: ['x'] }, /\[tree\] cannot be used with \[contentExclude\]/],
			['-t with --ci', { tree: true, contentInclude: ['x'] }, /\[tree\] cannot be used with \[contentInclude\]/],
			['-D with -o', { default: true, output: '.' }, /\[default\] cannot be used with \[output\]/],
			['-D with --dp', { default: true, directoryPath: '.' }, /\[default\] cannot be used with \[directoryPath\]/],
			['-D with -C', { default: true, createConfig: true }, /\[default\] cannot be used with \[createConfig\]/],
			['-s with -o', { skipSave: true, print: true, output: '.' }, /\[output\] cannot be used with \[skipSave\]/],
		]) {
			it(`rejects ${name}`, () => {
				assert.throws(() => validate(flags), message);
			});
		}

		it('accepts -t together with the tree-only and shared patterns', () => {
			const flags = { tree: true, treeExclude: ['x'], treeInclude: ['y'], exclude: ['z'] };

			assert.doesNotThrow(() => validate(flags));
		});

		it('ignores a conflicting flag that is false', () => {
			assert.doesNotThrow(() => validate({ default: false, output: '.' }));
		});

		it('ignores a conflicting flag that is an empty list', () => {
			assert.doesNotThrow(() => validate({ tree: true, contentExclude: [] }));
		});
	});

	describe('skip save', () => {
		it('rejects -s alone because the result would have nowhere to go', () => {
			assert.throws(() => validate({ skipSave: true }), /\[skipSave\] requires \[copy\] or \[print\]/);
		});

		for (const destination of ['copy', 'print']) {
			it(`accepts -s when ${destination} gives the result somewhere to go`, () => {
				const result = validate({ skipSave: true, [destination]: true });

				assert.equal(result.skipSave, true);
			});
		}

		it('accepts skipSave set to false without a destination', () => {
			assert.doesNotThrow(() => validate({ skipSave: false }));
		});
	});

	describe('diff', () => {
		for (const value of [undefined, true, false, 'full', 'short', 'lines']) {
			it(`accepts diff ${JSON.stringify(value)}`, () => {
				assert.doesNotThrow(() => validate({ diff: value }));
			});
		}

		it('rejects an unknown diff mode and lists the allowed ones', () => {
			assert.throws(() => validate({ diff: 'huge' }), /Invalid value "huge" for \[diff\]\. Allowed choices are full, short, lines/);
		});
	});
});
