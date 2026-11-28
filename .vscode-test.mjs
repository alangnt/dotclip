import { defineConfig } from '@vscode/test-cli';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export default defineConfig({
	files: 'out/test/**/*.test.js',
	// macOS caps socket paths at 103 chars; the default user-data dir inside
	// this project is too deep, so keep the test profile in the temp folder.
	launchArgs: ['--user-data-dir', join(tmpdir(), 'env-viewer-test')],
});
