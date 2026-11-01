import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd(), out=path.join(root,'dist');
const files=['index.html','styles.css','theme.css','editor-fixes.css','dashboard-actions.css','campaign-start.css','schedule-count.css','app.js','live-bridge.js','accounts.js'];
files.push('queue-timer.js');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8'};
const assets={};
assets['/reset-workspace.js']={body:fs.readFileSync(path.join(root,'reset-workspace.js'),'utf8'),type:types['.js']};
for(const file of files){const ext=path.extname(file);assets['/'+file]={body:fs.readFileSync(path.join(root,file),'utf8'),type:types[ext]||'text/plain; charset=utf-8'}}
fs.mkdirSync(path.join(out,'server'),{recursive:true});
fs.mkdirSync(path.join(out,'.openai'),{recursive:true});
const template=fs.readFileSync(path.join(root,'worker/index.js'),'utf8');
fs.writeFileSync(path.join(out,'server/index.js'),template.replace('__ASSETS__',JSON.stringify(assets)));
fs.copyFileSync(path.join(root,'.openai/hosting.json'),path.join(out,'.openai/hosting.json'));
