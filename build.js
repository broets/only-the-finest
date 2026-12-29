// Usage: node build.js [database address]. Joins the parts in src/ into one index.html.
const fs=require('fs'),vm=require('vm'),r=f=>fs.readFileSync(__dirname+'/'+f,'utf8'),db=process.argv[2]||'';
for(const f of [...fs.readdirSync(__dirname+'/src').filter(f=>f.endsWith('.js')).map(f=>'src/'+f),'shared/feel.js','shared/saved.js','match.js','data/check.js'])new vm.Script(r(f),{filename:f}); // each part has to stand on its own
fs.writeFileSync(__dirname+'/index.html',r('src/page.html').replace(/\/\*PART ([\w./-]+)\*\//g,(_,f)=>r(f).trimEnd()).replace("const DEFAULT_DB = '';",()=>`const DEFAULT_DB = ${JSON.stringify(db)};`));
// Impostor gets the same motion parts, and its files are stamped with their content, so phones never mix an old file with a new page.
{
const c=require('crypto'),p='impostor/index.html',sum=f=>c.createHash('sha1').update(r('impostor/'+f)).digest('hex').slice(0,8);
fs.copyFileSync(__dirname+'/shared/feel.css',__dirname+'/impostor/feel.css');for(const f of['feel','saved'])fs.copyFileSync(__dirname+`/shared/${f}.js`,__dirname+`/impostor/js/${f}.js`);
fs.writeFileSync(__dirname+'/'+p,r(p).replace(/(href|src)="((?:js\/)?[\w-]+\.(?:css|js))(?:\?v=\w+)?"/g,(_,a,f)=>`${a}="${f}?v=${sum(f)}"`));
}
