import * as vscode from 'vscode';

// Parser turns one line of text into { key, value }
// Matches lines like:  KEY=value   export KEY="value"   KEY = 'value'
// Comments (#...) and blank lines don't match, so they're skipped.
const ENV_LINE = /^\s*(?:export\s+)?([A-Za-z_][\w.-]*)\s*=\s*(.*)$/;

export function parseLine(text: string): { key: string; value: string } | undefined {
  const match = ENV_LINE.exec(text);
  if (!match) {
    return undefined;
  }

  const key = match[1];
  let value = match[2].trim();

  // Strip surrounding quotes: "abc" -> abc, 'abc' -> abc
  const quoted =
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")));
  if (quoted) {
    value = value.slice(1, -1);
  }

  return { key, value };
}

// CodeLens provider puts a clickable label above each variable
// VS Code calls provideCodeLenses() whenever the file opens or changes.
export class EnvCodeLensProvider implements vscode.CodeLensProvider {
  provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
    const lenses: vscode.CodeLens[] = [];

    for (let i = 0; i < document.lineCount; i++) {
      const line = document.lineAt(i);
      const entry = parseLine(line.text);
      if (!entry) {
        continue;
      }

      lenses.push(
        new vscode.CodeLens(line.range, {
          title: `$(copy) Copy ${entry.key}`,     // $(copy) = copy icon
          command: 'env-viewer.copyValue',        // must match package.json
          arguments: [entry.key, entry.value],    // passed to the command below
        }),
      );
    }

    return lenses;
  }
}

// VS Code calls this once when the extension starts
export function activate(context: vscode.ExtensionContext) {
  // The command: receives the arguments from the CodeLens
  const copyCommand = vscode.commands.registerCommand(
    'env-viewer.copyValue',
    async (key: string, value: string) => {
      await vscode.env.clipboard.writeText(value);
      vscode.window.setStatusBarMessage(`$(check) Copied ${key}`, 2000);
    },
  );

  // Attach the provider to files whose language is "environments"
  const lensProvider = vscode.languages.registerCodeLensProvider(
    { language: 'environments' },
    new EnvCodeLensProvider(),
  );

  // Anything pushed here is cleaned up automatically when the extension stops
  context.subscriptions.push(copyCommand, lensProvider);
}

export function deactivate() { }