import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { EnvCodeLensProvider, parseLine } from '../extension';

const SAMPLE_ENV = [
  '# database',
  'DB_URL="postgres://localhost:5432/app"',
  '',
  "export API_KEY='abc123'",
  'PORT=3000',
].join('\n');

// Opens an in-memory document (no file on disk) as a dotenv file
function openEnvDocument(content: string): Thenable<vscode.TextDocument> {
  return vscode.workspace.openTextDocument({ language: 'dotenv', content });
}

// Unit tests: parseLine() alone, no editor involved
suite('parseLine', () => {
  test('parses a plain KEY=value', () => {
    assert.deepStrictEqual(parseLine('PORT=3000'), { key: 'PORT', value: '3000' });
  });

  test('strips double quotes', () => {
    assert.deepStrictEqual(parseLine('NAME="hello world"'), { key: 'NAME', value: 'hello world' });
  });

  test('strips single quotes', () => {
    assert.deepStrictEqual(parseLine("NAME='hello'"), { key: 'NAME', value: 'hello' });
  });

  test('keeps a lone quote character as-is', () => {
    assert.deepStrictEqual(parseLine('NAME="'), { key: 'NAME', value: '"' });
  });

  test('handles the export prefix', () => {
    assert.deepStrictEqual(parseLine('export API_KEY=abc'), { key: 'API_KEY', value: 'abc' });
  });

  test('ignores spaces around = and the value', () => {
    assert.deepStrictEqual(parseLine('  KEY  =  value  '), { key: 'KEY', value: 'value' });
  });

  test('keeps = signs inside the value', () => {
    assert.deepStrictEqual(parseLine('TOKEN=a=b=c'), { key: 'TOKEN', value: 'a=b=c' });
  });

  test('accepts an empty value', () => {
    assert.deepStrictEqual(parseLine('EMPTY='), { key: 'EMPTY', value: '' });
  });

  test('drops an inline comment after an unquoted value', () => {
    assert.deepStrictEqual(parseLine('PORT=3000 # dev only'), { key: 'PORT', value: '3000' });
  });

  test('drops an inline comment after a quoted value', () => {
    assert.deepStrictEqual(parseLine('NAME="hello" # greeting'), { key: 'NAME', value: 'hello' });
    assert.deepStrictEqual(parseLine("NAME='hello'   #greeting"), { key: 'NAME', value: 'hello' });
  });

  test('keeps # inside quotes', () => {
    assert.deepStrictEqual(parseLine('PASS="a #b"'), { key: 'PASS', value: 'a #b' });
  });

  test('keeps # with no space before it', () => {
    assert.deepStrictEqual(parseLine('URL=https://x.com/#anchor'), {
      key: 'URL',
      value: 'https://x.com/#anchor',
    });
    assert.deepStrictEqual(parseLine('COLOR=#fff'), { key: 'COLOR', value: '#fff' });
  });

  test('treats a value that is only a comment as empty', () => {
    assert.deepStrictEqual(parseLine('EMPTY= # nothing yet'), { key: 'EMPTY', value: '' });
  });

  test('keeps quotes that appear inside a quoted value', () => {
    assert.deepStrictEqual(parseLine(`MSG="it's ok"`), { key: 'MSG', value: "it's ok" });
  });

  test('skips comments', () => {
    assert.strictEqual(parseLine('# KEY=value'), undefined);
  });

  test('skips blank lines', () => {
    assert.strictEqual(parseLine(''), undefined);
    assert.strictEqual(parseLine('   '), undefined);
  });

  test('skips keys that start with a digit', () => {
    assert.strictEqual(parseLine('1KEY=value'), undefined);
  });
});

// Provider tests: call provideCodeLenses() on a real document
suite('EnvCodeLensProvider', () => {
  test('creates one lens per variable, on the right lines', async () => {
    const doc = await openEnvDocument(SAMPLE_ENV);
    const lenses = new EnvCodeLensProvider().provideCodeLenses(doc);

    assert.deepStrictEqual(
      lenses.map((lens) => lens.range.start.line),
      [1, 3, 4], // line 0 is a comment, line 2 is blank
    );
  });

  test('each lens runs the copy command with key and value', async () => {
    const doc = await openEnvDocument(SAMPLE_ENV);
    const [first] = new EnvCodeLensProvider().provideCodeLenses(doc);

    assert.strictEqual(first.command?.title, '$(copy) Copy DB_URL');
    assert.strictEqual(first.command?.command, 'dotclip.copyValue');
    assert.deepStrictEqual(first.command?.arguments, ['DB_URL', 'postgres://localhost:5432/app']);
  });

  test('returns no lenses for a file with only comments', async () => {
    const doc = await openEnvDocument('# nothing here\n# still nothing');
    assert.strictEqual(new EnvCodeLensProvider().provideCodeLenses(doc).length, 0);
  });
});

// End-to-end: the extension as VS Code really loads it
suite('Extension (end-to-end)', () => {
  // Start the extension before these tests, like opening a .env file would
  suiteSetup(async () => {
    const extension = vscode.extensions.all.find((ext) => ext.packageJSON.name === 'dotclip');
    assert.ok(extension, 'dotclip extension not found');
    await extension.activate();
  });

  test('copy command writes the value to the clipboard', async () => {
    await vscode.env.clipboard.writeText('');
    await vscode.commands.executeCommand('dotclip.copyValue', 'PORT', '3000');

    assert.strictEqual(await vscode.env.clipboard.readText(), '3000');
  });

  test('VS Code shows our lenses on a dotenv document', async () => {
    const doc = await openEnvDocument(SAMPLE_ENV);
    // Ask VS Code for the lenses it would show in the editor
    const lenses = await vscode.commands.executeCommand<vscode.CodeLens[]>(
      'vscode.executeCodeLensProvider',
      doc.uri,
    );

    const titles = lenses.map((lens) => lens.command?.title);
    assert.deepStrictEqual(titles, [
      '$(copy) Copy DB_URL',
      '$(copy) Copy API_KEY',
      '$(copy) Copy PORT',
    ]);
  });

  test('a real .env.local file keeps the dotenv language and gets lenses', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dotclip-'));
    const file = path.join(dir, '.env.local');
    fs.writeFileSync(file, SAMPLE_ENV);

    try {
      const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(file));
      // dotclip must not take over the language, or syntax colors are lost
      assert.strictEqual(doc.languageId, 'dotenv');

      const lenses = await vscode.commands.executeCommand<vscode.CodeLens[]>(
        'vscode.executeCodeLensProvider',
        doc.uri,
      );
      assert.strictEqual(lenses.length, 3);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
