#!/usr/bin/env tsx

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const chatRoot = path.join(workspaceRoot, 'packages', 'tdesign-react-aigc');
const analysisDir = path.join(chatRoot, 'bundle-analysis');
const esDir = path.join(chatRoot, 'es');

console.info('🔍 TDesign React Chat 包体积分析报告');
console.info('='.repeat(50));

// 检查构建产物
if (!fs.existsSync(esDir)) {
  console.info('❌ 未找到构建产物，请先运行: pnpm run build:chat');
  process.exit(1);
}

// 检查分析报告
const analysisFiles = ['stats-es.html', 'stats-es-sunburst.html', 'stats-es-network.html'];
const existingFiles = analysisFiles.filter((file) => fs.existsSync(path.join(analysisDir, file)));

if (existingFiles.length === 0) {
  console.info('❌ 未找到分析报告，请运行: ANALYZE=true pnpm run build:chat');
  process.exit(1);
}

console.info('📊 可用的分析报告:');
existingFiles.forEach((file, index) => {
  const filePath = path.join(analysisDir, file);
  const size = (fs.statSync(filePath).size / 1024).toFixed(2);
  console.info(`${index + 1}. ${file} (${size} KB)`);
});

console.info('\n🚀 快速操作:');
console.info('open packages/tdesign-react-aigc/bundle-analysis/stats-es.html');
console.info('\n🔄 重新分析:');
console.info('ANALYZE=true pnpm run build:chat && pnpm -C internal/builds exec tsx ./chat/analyze-bundle.ts');
