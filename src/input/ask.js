import { input, confirm, select } from '@inquirer/prompts';
import { diffModes, diffModeDefault } from '../shared/constants.js';

export function buildAskAbout(flags, prompts = { input, confirm, select }) {
	const ask = async (prompt, message, defaultVal, presetValue, extra = {}) => {
		if (presetValue !== undefined) {
			console.log(`\n${message}\n"${presetValue}" has been selected as the preset value`);
			return presetValue;
		}

		if (flags.default || flags.nonInteractive) {
			console.log(`\n${message}\n"${defaultVal}" has been selected as the default`);
			return defaultVal;
		}

		return await prompt({ message, default: defaultVal, ...extra });
	};

	return {
		dirPath: () => ask(prompts.input, "Your directory path :", "./", flags.directoryPath),
		outputPath: () => ask(prompts.input, "Your output path :", "./", flags.output),
		addConfigFile: () => ask(prompts.confirm, "Do you want to add a config file :", false, flags.createConfig),
		diffMode: () => ask(prompts.select, "What should the diff include :", diffModeDefault, typeof flags.diff === 'string' ? flags.diff : undefined, { choices: diffModes }),
	};
}
