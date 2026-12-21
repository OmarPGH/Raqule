import { Readable } from 'node:stream';
import { mock } from 'node:test';

class ProcessExit extends Error {
	constructor(code) {
		super(`process.exit(${code})`);
		this.code = code;
	}
}

function captureStream(stream, chunks) {
	const originalWrite = stream.write;

	return mock.method(stream, 'write', (chunk, ...rest) => {
		if (typeof chunk !== 'string') return originalWrite.call(stream, chunk, ...rest);

		chunks.push(chunk);
		return true;
	});
}

function closeStdin() {
	const original = Object.getOwnPropertyDescriptor(process, 'stdin');

	Object.defineProperty(process, 'stdin', { value: Readable.from([]), configurable: true });

	return () => Object.defineProperty(process, 'stdin', original);
}

export async function captureProcess(action, { exitThrows = true } = {}) {
	const stdout = [];
	const stderr = [];
	const exitCodes = [];
	const captures = [captureStream(process.stdout, stdout), captureStream(process.stderr, stderr)];
	const exit = mock.method(process, 'exit', (code) => {
		exitCodes.push(code);
		if (exitThrows) throw new ProcessExit(code);
	});
	const restoreStdin = closeStdin();
	let status = 0;
	let value;

	try {
		value = await action({ exitCodes, output: () => stdout.join('') });
	} catch (error) {
		status = error instanceof ProcessExit ? error.code : 1;
		if (!(error instanceof ProcessExit)) stderr.push(`${error.message}\n`);
	} finally {
		restoreStdin();
		exit.mock.restore();
		captures.forEach((capture) => capture.mock.restore());
	}

	return { status: exitCodes[0] ?? status, value, stdout: stdout.join(''), stderr: stderr.join('') };
}
