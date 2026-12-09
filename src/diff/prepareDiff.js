import { generateTree } from '../core/index.js';
import { formatSummary } from '../utils/format.js';
import { diffModes, fileStatus } from '../shared/constants.js';
import { getGatherableChanges } from './getGatherableChanges.js';
import { buildChangesTree } from './buildChangesTree.js';
import { markStatuses } from './markStatuses.js';
import { showOnlyLines } from './showOnlyLines.js';

export async function prepareDiff(dirPath, flags, configuration, askAbout) {
	const changes = await getGatherableChanges(dirPath, flags, configuration);
	if (!changes.length) return null;

	const diffMode = flags.tree ? undefined : await askAbout.diffMode();
	const { fullTree, onlyLines } = diffModes.find(({ value }) => value === diffMode) ?? {};

	return {
		treeStr: fullTree ? await generateTree(dirPath, flags, configuration) : buildChangesTree(dirPath, changes, flags, configuration),
		onlyPaths: new Set(changes.filter(({ status }) => status !== fileStatus.deleted).map(({ relativePath }) => relativePath)),
		summary: formatSummary(changes),
		shapeFiles: async (filesTree) => {
			const files = markStatuses(changes, filesTree);
			if (onlyLines) await showOnlyLines(dirPath, files);
			return filesTree;
		},
	};
}
