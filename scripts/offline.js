import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';

const path=resolve(process.argv[2] || '../offline/cedar-wasm-4.16.0.tgz');
const lock=JSON.parse(readFileSync('package-lock.json','utf8'));
const digest='sha512-'+createHash('sha512').update(readFileSync(path)).digest('base64');
if(digest!==lock.packages['node_modules/@cedar-policy/cedar-wasm'].integrity)
  throw Error('Cedar package checksum mismatch. Installation stopped.');
execFileSync(process.execPath,[process.env.npm_execpath,'install','--offline','--ignore-scripts','--no-audit','--no-fund','--no-save',path],{stdio:'inherit'});
