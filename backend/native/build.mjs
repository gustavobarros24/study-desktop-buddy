import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';

const root = resolve(import.meta.dirname, '../..');
const sourceDir = join(import.meta.dirname, 'study-guard');
const outputDir = resolve(root, process.env.BUILD_DIR ?? 'out', 'native');
const output = join(outputDir, 'study-guard.exe');
const framework = join(
  process.env.SystemRoot ?? 'C:\\Windows',
  'Microsoft.NET/Framework64/v4.0.30319',
);
const compiler = join(framework, 'csc.exe');
const references = [
  'WPF/UIAutomationClient.dll',
  'WPF/UIAutomationTypes.dll',
  'WPF/WindowsBase.dll',
  'System.Web.Extensions.dll',
];

const sources = readdirSync(sourceDir)
  .filter((name) => name.endsWith('.cs'))
  .map((name) => join(sourceDir, name));

const isCurrent = () => {
  if (!existsSync(output)) return false;
  const builtAt = statSync(output).mtimeMs;
  return sources.every((source) => statSync(source).mtimeMs < builtAt);
};

const compile = () => {
  mkdirSync(outputDir, { recursive: true });
  const { status, error } = spawnSync(
    compiler,
    [
      '/nologo',
      '/target:exe',
      '/optimize+',
      '/warnaserror+',
      `/out:${output}`,
      ...references.map((path) => `/r:${join(framework, path)}`),
      ...sources,
    ],
    { stdio: 'inherit' },
  );
  if (error) throw error;
  process.exitCode = status ?? 1;
};

if (!existsSync(compiler)) {
  process.stderr.write(
    'The study guard helper needs the Windows .NET Framework compiler; skipped\n',
  );
} else if (!isCurrent()) {
  compile();
}
