// Usage: node build.js [database address]. Joins the parts into one index.html.
const fs=require('fs'),r=f=>fs.readFileSync(__dirname+'/'+f,'utf8'),db=process.argv[2]||'';
fs.writeFileSync(__dirname+'/index.html',r('src.html').replace('/*QR*/',()=>r('qr.js')).replace('/*ENGINE*/',()=>r('engine.js')).replace("const DEFAULT_DB = '';",()=>`const DEFAULT_DB = ${JSON.stringify(db)};`));
// Stamp Impostor's files with their content, so phones never mix an old file with a new page.
{
const c=require('crypto'),p='impostor/index.html',sum=f=>c.createHash('sha1').update(r('impostor/'+f)).digest('hex').slice(0,8);
fs.writeFileSync(__dirname+'/'+p,r(p).replace(/(href|src)="((?:js\/)?[\w-]+\.(?:css|js))(?:\?v=\w+)?"/g,(_,a,f)=>`${a}="${f}?v=${sum(f)}"`));
}
