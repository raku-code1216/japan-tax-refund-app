import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const files = [
  'src/data/domain.js',
  'src/i18n.js',
  'src/calculator.js',
  'src/receiptParser.js',
  'src/scanner.js',
  'src/store.js',
  'src/main.js',
];

function stripModuleSyntax(rawCode) {
  const code = rawCode.replace(/^\uFEFF/, '');
  let out = code.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\r?\n/gm, '');
  out = out.replace(/^export\s+(?=(?:const|let|var|function|async\s+function|class)\b)/gm, '');
  return out;
}

const chunks = files.map((rel) => {
  const raw = fs.readFileSync(path.join(__dirname, rel), 'utf8');
  return '// === ' + rel + ' ===\n' + stripModuleSyntax(raw).trim();
});

const bundle = '(() => {\n  "use strict";\n\n' + chunks.join('\n\n') + '\n})();\n';
fs.writeFileSync(path.join(__dirname, 'app.bundle.js'), bundle, 'utf8');
console.log('Built app.bundle.js (' + bundle.length + ' bytes)');
