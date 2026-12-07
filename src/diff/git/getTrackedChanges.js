import { fileStatus, gitStatusLetters } from '../../shared/constants.js';

export async function getTrackedChanges(git) {
	const { files } = await git.diffSummary(['--name-status', '--no-renames', '--relative', 'HEAD']);

	return files.map(({ file, status }) => ({
		relativePath: file,
		status: gitStatusLetters[status] ?? fileStatus.modified,
	}));
}
