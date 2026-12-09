import fs from 'node:fs';
import { binarySampleBytes } from '../shared/constants.js';

export async function readTextFile(filePath) {
	const fileHandle = await fs.promises.open(filePath, 'r');

	try {
		const sample = Buffer.alloc(binarySampleBytes);
		const { bytesRead } = await fileHandle.read(sample, 0, binarySampleBytes, 0);

		if (sample.subarray(0, bytesRead).includes(0)) return null;

		return await fileHandle.readFile('utf8');
	} finally {
		await fileHandle.close();
	}
}
