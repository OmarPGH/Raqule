import { sectionEnd } from '../shared/constants.js';

export function formatTree(treeStr) {
	return `Project Tree:\n\n\`\`\`\n${treeStr}\n\`\`\`\n\n${sectionEnd}`;
}

export function formatSummary(changes) {
	const lines = changes.map(({ relativePath, status }) => `- ${status}: ${relativePath}`).join('\n');
	return `Changes since the last commit:\n\n${lines}\n\n${sectionEnd}`;
}

export function formatFiles(filesObj) {
	function formatEntries(entries, formattedFiles = []) {
		for (const name of Object.keys(entries)) {
			const entry = entries[name];

			if (entry.isFolder) {
				formatEntries(entry.children, formattedFiles);
				continue;
			}

			const mark = entry.status ? ` (${entry.status})` : '';
			formattedFiles.push(`${entry.relativePath}${mark} Content :\n\n\`\`\`\`\`${entry.extension}\n${entry.content}\n\`\`\`\`\`\n\n${sectionEnd}`);
		}

		return formattedFiles;
	}

	return formatEntries(filesObj).join('');
}

export function formatFinal(formattedTree, formattedFiles) {
	return formattedTree + formattedFiles;
}