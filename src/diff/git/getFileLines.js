import { diffContextLines, binaryPlaceholder } from '../../shared/constants.js';

export async function getFileLines(git, relativePath) {
	const output = await git.diff([
		`--unified=${diffContextLines}`,
		'--no-color',
		'--no-ext-diff',
		'--no-textconv',
		'--relative',
		'HEAD',
		'--',
		`:(literal)${relativePath}`,
	]);
	const start = output.indexOf('\n@@');

	if (start !== -1) return output.slice(start + 1).trimEnd();
	return /^Binary files .+ differ$/m.test(output) ? binaryPlaceholder : '';
}
