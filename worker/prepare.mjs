import {copyFile, mkdir, writeFile} from 'node:fs/promises';

const assets = new URL('../.deploy/', import.meta.url);
const endpoint = process.env.HARDNESS_JUDGE_URL || '';
if (endpoint && new URL(endpoint).protocol !== 'https:') {
  throw new Error('HARDNESS_JUDGE_URL must use HTTPS');
}
await mkdir(assets, {recursive: true});
await Promise.all([
  ...['index.html', 'questions.json'].map(file =>
    copyFile(new URL('../' + file, import.meta.url), new URL(file, assets))),
  writeFile(new URL('judge-config.js', assets), 'globalThis.HARDNESS_JUDGE_URL = ' +
    JSON.stringify(endpoint) + ';\n'),
]);
console.log('Prepared Hardness assets in .deploy/');
