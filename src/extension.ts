import * as vscode from 'vscode';

// Parser turns one line of text into { key, value }
// Matches lines like:  KEY=value   export KEY="value"   KEY = 'value'
// Comments (#...) and blank lines don't match, so they're skipped.
// The value is captured raw (leading spaces kept) so inline comments can be detected.
const ENV_LINE = /^\s*(?:export\s+)?([A-Za-z_][\w.-]*)\s*=(.*)$/;

// A quoted value, optionally followed by an inline comment:  "abc"  # note
// Lazy (.*?) stops at the first closing quote that ends the value.
const QUOTED_VALUE = /^(["'])(.*?)\1\s*(?:#.*)?$/;

// In an unquoted value, # starts a comment only after whitespace,
// so URLs like https://x.com/#anchor stay intact.
const INLINE_COMMENT = /\s#.*$/;

export function parseLine(text: string): { key: string; value: string } | undefined {
  const match = ENV_LINE.exec(text);
  if (!match) {
    return undefined;
  }

  const key = match[1];
  const raw = match[2];

  // Quoted: keep what's inside the quotes, drop anything after
  const quoted = QUOTED_VALUE.exec(raw.trim());
  if (quoted) {
    return { key, value: quoted[2] };
  }

  // Unquoted: drop the inline comment, then the surrounding spaces
  return { key, value: raw.replace(INLINE_COMMENT, '').trim() };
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
          command: 'dotclip.copyValue',        // must match package.json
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
    'dotclip.copyValue',
    async (key: string, value: string) => {
      await vscode.env.clipboard.writeText(value);
      vscode.window.setStatusBarMessage(`$(check) Copied ${key}`, 2000);
    },
  );

  // Attach the provider to .env files without replacing their language,
  // so VS Code's built-in "dotenv" syntax colors keep working.
  // The filename pattern also catches .env files that another extension
  // (e.g. DotENV) has given a different language id.
  const lensProvider = vscode.languages.registerCodeLensProvider(
    [{ language: 'dotenv' }, { pattern: '**/.env*' }],
    new EnvCodeLensProvider(),
  );

  // Anything pushed here is cleaned up automatically when the extension stops
  context.subscriptions.push(copyCommand, lensProvider);
}

export function deactivate() { }