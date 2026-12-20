import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const read=file=>readFileSync(file,'utf8');
const base64=file=>readFileSync(file).toString('base64');
// Inline this small, acyclic graph of static ES modules so the demo opens from disk.
function moduleURL(file) {
  const code=read(file).replace(/from '([.][^']+)'/g,(_,path)=>
    "from '"+moduleURL(resolve(dirname(file),path))+"'");
  return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
}
export function build(local=false){
  const vendor='node_modules/@cedar-policy/cedar-wasm/web/cedar_wasm';
  const js=`import init,* as cedar from '${moduleURL(vendor+'.js')}';
    import {mount} from '${moduleURL('public/app.js')}';
    try{
      const bytes=Uint8Array.from(atob('${base64(vendor+'_bg.wasm')}'),c=>c.charCodeAt(0));
      await init({module_or_path:bytes});
      mount(cedar,${JSON.stringify(read('aws/interrupt.cedar'))},${JSON.stringify(read('docs/Apache-2.0.txt'))},${Boolean(local)});
    }catch(err){
      document.getElementById('status').textContent='Listener unavailable';
      document.getElementById('sub').textContent=err.message;
      document.getElementById('engine').textContent='Monitoring is off';
      console.error(err);
    }`;
  const css=read('public/view/theme.css').replace('url("winter.png")',()=>'url("data:image/png;base64,'+base64('public/assets/winter.png')+'")');
  return read('public/index.html')
    .replace('/* STYLES */',()=>css)
    .replace('/* BOOT */',()=>js);
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  mkdirSync('dist',{recursive:true});
  writeFileSync('dist/index.html',build());
  console.log('Standalone app written to dist/index.html');
}
