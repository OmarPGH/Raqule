import { program, Option } from 'commander';
import packageInfo from '../../package.json' with { type: 'json' }
import { outputFileName, configFileName, diffModes } from '../shared/constants.js';

program
    .description(packageInfo.description)
    .version(packageInfo.version)
    .option('-a, --all', "Don't apply the default ignore list (e.g. .git, .env, node_modules, target). Not recommended & Unsafe")
    .option('-c, --copy', 'Copy the result/output to your clipboard')
    .option('-C, --create-config', `Create ${configFileName} if the project has none, without asking`)
    .option('-s, --skip-save', `Skip saving the output file (${outputFileName})`)
    .addOption(new Option('-d, --depth <value>', 'Set the maximum folder depth. Accepts a whole number (1 or greater), or `infinity`/`inf`/`max` (case-insensitive) for no limit. Defaults to `Infinity` (no limit) when omitted').default(Infinity, 'Infinity'))
    .option('-D, --default', "Automatically selects the default option for prompts & confirmations")
    .option('--df, --diff [mode]', `Gather only what changed since the last commit (${diffModes.map(({ value }) => value).join(', ')})`)
    .option('--dp, --directory-path <path>', 'The project directory to gather (skips the directory prompt)')
    .option('-e, --exclude <patterns...>', 'Skip these names in the contents, and do not expand them in the tree')
    .option('--ce, --content-exclude <patterns...>', 'Skip these names in the contents only')
    .option('--te, --tree-exclude <patterns...>', 'Do not expand these folders in the tree (they are still listed)')
    .option('-i, --include <patterns...>', 'Remove these names from the ignore list, even if ignored by default or by -e')
    .option('--ci, --content-include <patterns...>', 'Same as --include, but for the contents only')
    .option('--ti, --tree-include <patterns...>', 'Same as --include, but for the tree only')
    .option('-m, --max <number>', 'Set the maximum output tokens (whole number, 1 or greater)')
    .option('-n, --non-interactive', 'Never prompt: use the values passed by flags (-o, --dp, -C) and the defaults for the rest')
    .option('-o, --output <path>', `The folder where ${outputFileName} is saved (skips the output path prompt)`)
    .option('-p, --print', `Print the result in the terminal`)
    .option('-t, --tree', 'Generate only the project tree, without file contents')
    .option('-T, --tokens', 'Display estimated total token count for the output');

function flagLabel(key) {
    const option = program.options.find((candidate) => candidate.attributeName() === key);

    return [option.short, option.long].filter(Boolean).join('/');
}

function readFlags() {
    program.parse(process.argv);

    return program.opts();
}

export { readFlags, flagLabel };
