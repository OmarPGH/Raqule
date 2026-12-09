import { fileStatus } from '../shared/constants.js';
import { openRepository } from './git/openRepository.js';
import { getFileLines } from './git/getFileLines.js';

function markAllAdded(content) {
	if (!content) return '';
	return content.replace(/\n$/, '').split('\n').map((line) => `+${line}`).join('\n');
}

export async function showOnlyLines(dirPath, files) {
	const git = await openRepository(dirPath);

	for (const file of files) {
		if (file.isBinary) continue;

		file.content = file.status === fileStatus.untracked
			? markAllAdded(file.content)
			: await getFileLines(git, file.relativePath);
		file.extension = 'diff';
	}
}
