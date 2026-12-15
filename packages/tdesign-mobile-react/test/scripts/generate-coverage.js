import camelCase from 'camelcase';
import DomParser from 'dom-parser';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const parser = new DomParser();

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const testRoot = path.resolve(scriptDir, '..');
const workspaceRoot = path.resolve(testRoot, '../../..');

const COVERAGE_INDEX_PATH = path.join(testRoot, 'coverage/index.html');
const OUTPUT_PATH = path.join(workspaceRoot, 'packages/tdesign-mobile-react/site/test-coverage.js');

function checkTargetCoverage(name) {
  const list = name.split('/');
  const idx = list.indexOf('mobile-components');
  if (idx === -1 || idx === list.length - 1) {
    return [false, ''];
  }
  return [true, list[idx + 1]];
}

function formatObjectKey(key) {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? key : `'${String(key).replace(/'/g, "\\'")}'`;
}

function serializeCoverage(resultCoverage) {
  const keys = Object.keys(resultCoverage).sort((a, b) => a.localeCompare(b));
  const lines = keys.map((key) => {
    const metrics = resultCoverage[key];
    return `  ${formatObjectKey(key)}: { statements: '${metrics.statements}', branches: '${metrics.branches}', functions: '${metrics.functions}', lines: '${metrics.lines}' },`;
  });

  return `export default {\n${lines.join('\n')}\n};\n`;
}

fs.readFile(COVERAGE_INDEX_PATH, 'utf8', (err, html) => {
  if (err) {
    console.info('please execute pnpm test:unit-coverage first!', err);
    return;
  }

  const dom = parser.parseFromString(html);
  const tds = dom.getElementsByTagName('td');

  const size = 10;
  const groups = Math.ceil(tds.length / size);

  const resultCoverage = {};
  for (let i = 0; i < groups; i++) {
    const item = tds.slice(i * size, (i + 1) * size);
    const dataVal = item[0]?.getAttribute('data-value');
    if (!dataVal) continue;

    const [valid, targetName] = checkTargetCoverage(dataVal);
    if (!valid) continue;

    const key = camelCase(targetName);
    resultCoverage[key] = {
      statements: `${item[2].getAttribute('data-value')}%`,
      branches: `${item[4].getAttribute('data-value')}%`,
      functions: `${item[6].getAttribute('data-value')}%`,
      lines: `${item[8].getAttribute('data-value')}%`,
    };
  }

  fs.writeFileSync(OUTPUT_PATH, serializeCoverage(resultCoverage));
  console.info('successful re-generate coverage');
});
