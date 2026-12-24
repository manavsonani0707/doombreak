import {readFileSync, mkdirSync, copyFileSync, rmSync} from 'node:fs';
const shell = readFileSync('sw.js','utf8').split('const files = [')[1].split('].map')[0];
const files = [...shell.matchAll(/'([A-Za-z0-9_.-]+)'/g)].map(m=>m[1]);
if(!files.includes('app.js') || !files.includes('index.html'))throw Error('Check the offline manifest.');
rmSync('site-dist',{recursive:true,force:true});
mkdirSync('site-dist');
for (const file of [...files,'sw.js','icon.svg']) copyFileSync(file,'site-dist/'+file);
