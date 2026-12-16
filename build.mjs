import { build } from 'esbuild';
await build({ entryPoints: { app: 'src/main.js' }, bundle: true, minify: true, format: 'esm', target: 'es2020', outdir: '.', legalComments: 'none', treeShaking: true });
await build({ entryPoints: { style: 'src/style.css' }, bundle: true, minify: true, outdir: '.', allowOverwrite: true });
console.log('built');
