#!/usr/bin/env node
/**
 * Standalone PDF text extraction script.
 * Runs outside of Turbopack to avoid bundler interference with pdfjs-dist worker.
 *
 * Usage: echo <base64-pdf> | node scripts/extract-pdf.mjs
 * Output: extracted text on stdout
 */

import { PDFParse } from 'pdf-parse';
import { resolve, dirname } from 'path';
import { createRequire } from 'module';
import { pathToFileURL } from 'url';

const require = createRequire(import.meta.url);

// Resolve the worker file path using standard Node.js require
const pkgPath = require.resolve('pdfjs-dist/package.json');
const workerPath = resolve(dirname(pkgPath), 'legacy', 'build', 'pdf.worker.mjs');
PDFParse.setWorker(pathToFileURL(workerPath).href);

// Read base64-encoded PDF from stdin
const chunks = [];
for await (const chunk of process.stdin) {
  chunks.push(chunk);
}
const base64 = Buffer.concat(chunks).toString('utf-8').trim();
const pdfBuffer = Buffer.from(base64, 'base64');

const parser = new PDFParse({ data: new Uint8Array(pdfBuffer) });
const result = await parser.getText();
await parser.destroy();

process.stdout.write(result.text);
