#!/usr/bin/env node
/**
 * Safely extract static JavaScript literals and JSON.parse string literals from the Cybercab bundle.
 * Uses the TypeScript AST; the application bundle is never executed.
 * Usage: node tools/extract-cybercab-world.mjs --bundle path/to/index-*.js [--out src/world/data/cybercab]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let ts;
try { ts = require('typescript'); }
catch { console.error('TypeScript is required. Run npm install first.'); process.exit(1); }
function arg(name, fallback) { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : fallback; }
const bundlePath = arg('--bundle');
const outputDir = path.resolve(arg('--out', 'src/world/data/cybercab'));
if (!bundlePath) { console.error('Missing --bundle <path-to-index-*.js>'); process.exit(2); }
const absoluteBundlePath = path.resolve(bundlePath);
if (!fs.existsSync(absoluteBundlePath)) { console.error('Bundle not found: ' + absoluteBundlePath); process.exit(2); }
const sourceText = fs.readFileSync(absoluteBundlePath, 'utf8');
const sourceFile = ts.createSourceFile(path.basename(absoluteBundlePath), sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
const wanted = new Map([
 ['Vm', { file:'main-road-layout.json', description:'Main road centerline, lane and marking layout.' }],
 ['eb', { file:'robotaxi-stops.json', description:'Robotaxi route/stop waypoint records.' }],
 ['rb', { file:'expansion-sockets.json', description:'World expansion socket definitions.' }],
 ['ib', { file:'expansion-connectors.json', description:'World expansion connector definitions.' }],
 ['sb', { file:'traffic-rule.json', description:'Source traffic-rule/handedness token.' }],
 ['ab', { file:'expansion-traffic-light-poles.json', description:'Additional traffic signal pole placements.' }],
 ['ob', { file:'curb-pickup-zones.json', description:'Source curb pickup/drop-off zones with curb and sidewalk polylines.' }],
]);
const declarations = new Map([...wanted.keys()].map(k => [k, []]));
function visit(node) {
 if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && declarations.has(node.name.text)) declarations.get(node.name.text).push(node.initializer ?? null);
 ts.forEachChild(node, visit);
}
visit(sourceFile);
function propertyName(name) {
 if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text;
 throw new Error('Unsupported property name syntax: ' + ts.SyntaxKind[name.kind]);
}
function readLiteral(node) {
 if (ts.isParenthesizedExpression(node)) return readLiteral(node.expression);
 if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
 if (ts.isNumericLiteral(node)) return Number(node.text);
 if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
 if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
 if (node.kind === ts.SyntaxKind.NullKeyword) return null;
 if (ts.isPrefixUnaryExpression(node)) {
  const value = readLiteral(node.operand);
  if (node.operator === ts.SyntaxKind.MinusToken && typeof value === 'number') return -value;
  if (node.operator === ts.SyntaxKind.PlusToken && typeof value === 'number') return value;
  if (node.operator === ts.SyntaxKind.ExclamationToken) return !value;
  throw new Error('Unsupported unary expression: ' + node.getText(sourceFile));
 }
 if (ts.isArrayLiteralExpression(node)) return node.elements.map(element => {
  if (ts.isSpreadElement(element)) throw new Error('Spread elements are not allowed.');
  return readLiteral(element);
 });
 if (ts.isObjectLiteralExpression(node)) {
  const result = {};
  for (const property of node.properties) {
   if (!ts.isPropertyAssignment(property)) throw new Error('Unsupported object member: ' + ts.SyntaxKind[property.kind]);
   const key = propertyName(property.name);
   if (Object.hasOwn(result, key)) throw new Error('Duplicate object key: ' + key);
   result[key] = readLiteral(property.initializer);
  }
  return result;
 }
 throw new Error('Unsupported literal syntax: ' + ts.SyntaxKind[node.kind] + ' (' + node.getText(sourceFile).slice(0,100) + ')');
}
function readDatasetValue(node) {
 if (
  ts.isCallExpression(node) &&
  ts.isPropertyAccessExpression(node.expression) &&
  ts.isIdentifier(node.expression.expression) &&
  node.expression.expression.text === 'JSON' &&
  node.expression.name.text === 'parse' &&
  node.arguments.length === 1
 ) {
  const encoded = readLiteral(node.arguments[0]);
  if (typeof encoded !== 'string') throw new Error('JSON.parse dataset argument must be a static string literal.');
  try { return JSON.parse(encoded); }
  catch (error) { throw new Error('Invalid static JSON.parse dataset: ' + error.message); }
 }
 return readLiteral(node);
}
function count(value) { return Array.isArray(value) ? value.length : value && typeof value === 'object' ? Object.keys(value).length : 1; }
fs.mkdirSync(outputDir, { recursive:true });
const manifest = {
 sourceArchive:'archive/Cybercab-Robotaxi-v0.54.0-production.zip',
 sourceBundle:'assets/index-ZQQV1x2t.js',
 extractionMethod:'TypeScript compiler AST; static literals only; bundle is never executed',
 coordinateMetadata:{
  sourceWorld:'right-handed; units metres; +X right, +Y up, +Z forward (source declaration)',
  conversion:'No coordinate conversion is applied by this extractor. Consumers must use an explicit tested transform.'
 },
 datasets:[]
};
for (const [name, descriptor] of wanted) {
 const matches = declarations.get(name);
 if (matches.length !== 1 || !matches[0]) throw new Error('Expected exactly one initialized declaration for ' + name + '; found ' + matches.length + '.');
 const declaration = matches[0];
 const value = readDatasetValue(declaration);
 fs.writeFileSync(path.join(outputDir, descriptor.file), JSON.stringify(value, null, 2) + '\n', 'utf8');
 const location = sourceFile.getLineAndCharacterOfPosition(declaration.getStart(sourceFile));
 manifest.datasets.push({ variable:name, file:descriptor.file, description:descriptor.description, recordsOrKeys:count(value), sourceLine:location.line + 1 });
 console.log(name + ' -> ' + descriptor.file + ' (' + count(value) + ' records/keys)');
}
fs.writeFileSync(path.join(outputDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('Wrote ' + manifest.datasets.length + ' datasets and manifest to ' + outputDir);
