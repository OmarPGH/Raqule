export const outputFileName = "raqule-output.md";
export const configFileName = "raqule-config.toml";
export const configurationDefault = { ignore: [], defaultOptions: {} };
export const fileStatus = { modified: "modified", added: "added", deleted: "deleted", untracked: "untracked" };
export const gitStatusLetters = { A: fileStatus.added, M: fileStatus.modified, D: fileStatus.deleted };
export const diffModes = [
	{ value: "full", description: "The whole project tree + the changed files", fullTree: true },
	{ value: "short", description: "Only the changed files, in the tree and the contents" },
	{ value: "lines", description: "Only the changed tree + the added and removed lines", onlyLines: true },
];
export const diffModeDefault = "full";
export const depthInfinityAliases = ["infinity", "inf", "max"];
export const flagConflicts = {
	default: ["output", "directoryPath", "createConfig"],
	output: ["skipSave"],
	tree: ["contentExclude", "contentInclude"],
};
export const diffContextLines = 3;
export const treeSymbols = { middle: "├── ", last: "└── ", pipe: "│   ", space: "    " };
export const sectionEnd = `${"-".repeat(5)}~END~${"-".repeat(5)}\n\n`;
export const binaryPlaceholder = "[Binary file skipped]";
export const binarySampleBytes = 8000;
