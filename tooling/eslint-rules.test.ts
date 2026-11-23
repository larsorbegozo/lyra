/**
 * @jest-environment node
 */
// Proves the CLAUDE.md rules in eslint.config.js actually fire, so a config change cannot quietly switch one off.
import { ESLint } from 'eslint';

// Load the config directly: ESLint's own config-file loader uses a dynamic import that Jest cannot run.
const config = jest.requireActual('../eslint.config.js');
const eslint = new ESLint({ cwd: process.cwd(), overrideConfigFile: true, overrideConfig: config });

async function ruleIds(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.map((m) => m.ruleId ?? 'fatal');
}

describe('src/core boundary', () => {
  it.each([
    "import { View } from 'react-native';",
    "import { useState } from 'react';",
    "import * as SQLite from 'expo-sqlite';",
    "import { createClient } from '@supabase/supabase-js';",
    "import { create } from 'zustand';",
    "import { APP_NAME } from '@/ui/brand';",
  ])('rejects %s', async (code) => {
    expect(await ruleIds(`${code}\nexport {};\n`, 'src/core/learning/example.ts')).toContain('no-restricted-imports');
  });

  it('allows imports from inside core', async () => {
    const ids = await ruleIds("import { x } from './types';\nexport { x };\n", 'src/core/learning/example.ts');
    expect(ids).not.toContain('no-restricted-imports');
  });
});

describe('colors only in the theme', () => {
  it.each(["'#FF0000'", "'#fff'", "'rgba(0, 0, 0, 0.5)'", "'hsl(10, 50%, 50%)'"])('rejects %s in a feature', async (color) => {
    expect(await ruleIds(`export const c = ${color};\n`, 'src/features/x/style.ts')).toContain('no-restricted-syntax');
  });

  it('allows colors in src/ui/theme', async () => {
    expect(await ruleIds("export const primary = '#FF0000';\n", 'src/ui/theme.ts')).toEqual([]);
  });
});

describe('no hard-coded UI text', () => {
  it('rejects text inside JSX', async () => {
    const code = "import { Text } from 'react-native';\nexport const A = () => <Text>Hola</Text>;\n";
    expect(await ruleIds(code, 'src/features/x/a.tsx')).toContain('no-restricted-syntax');
  });
});

describe('deprecated packages', () => {
  it('rejects expo-av', async () => {
    expect(await ruleIds("import { Audio } from 'expo-av';\nexport { Audio };\n", 'src/features/x/a.ts')).toContain(
      'no-restricted-imports',
    );
  });
});
