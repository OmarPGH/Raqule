export const outputFileName = "raqule-output.md";
export const configFileName = "raqule-config.toml";
export const configurationDefault = { ignore: [] };
export const fileStatus = { modified: "modified", added: "added", deleted: "deleted", untracked: "untracked" };
export const gitStatusLetters = { A: fileStatus.added, M: fileStatus.modified, D: fileStatus.deleted };
export const diffModes = [
	{ value: "full", description: "The whole project tree + the changed files", fullTree: true },
	{ value: "short", description: "Only the changed files, in the tree and the contents" },
	{ value: "lines", description: "Only the changed tree + the added and removed lines" },
];
export const diffModeDefault = "full";
export const treeSymbols = { middle: "├── ", last: "└── ", pipe: "│   ", space: "    " };
