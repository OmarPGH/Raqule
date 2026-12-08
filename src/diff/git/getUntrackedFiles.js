import { fileStatus } from '../../shared/constants.js';

export async function getUntrackedFiles(git) {
	const folderInRepo = await git.revparse(['--show-prefix']);
	const { not_added } = await git.status(['-uall', '--', '.']);

	return not_added.filter((file) => !file.endsWith('/')).map((file) => ({
		relativePath: file.slice(folderInRepo.length),
		status: fileStatus.untracked,
	}));
}
