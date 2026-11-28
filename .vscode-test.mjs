import { defineConfig } from '@vscode/test-cli';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// macOS caps socket paths at 103 chars; the default user-data dir inside
// this project is too deep, so keep the test profile in the temp folder.
const userDataDir = join(tmpdir(), 'dotclip-test');

// Settings for the test copy of VS Code only (your real VS Code is untouched).
// Turning off the built-in AI/agent features removes their log noise.
mkdirSync(join(userDataDir, 'User'), { recursive: true });
writeFileSync(
  join(userDataDir, 'User', 'settings.json'),
  JSON.stringify({ 'chat.disableAIFeatures': true }, null, 2),
);

export default defineConfig({
  files: 'out/test/**/*.test.js',
  launchArgs: ['--user-data-dir', userDataDir, '--disable-extensions'],
});
