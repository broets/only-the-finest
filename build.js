// Usage: node build.js [database address]. Joins the parts into one index.html.
const fs=require('fs'),r=f=>fs.readFileSync(__dirname+'/'+f,'utf8'),db=process.argv[2]||'';
fs.writeFileSync(__dirname+'/index.html',r('src.html').replace('/*QR*/',()=>r('qr.js')).replace('/*ENGINE*/',()=>r('engine.js')).replace("const DEFAULT_DB = '';",()=>`const DEFAULT_DB = ${JSON.stringify(db)};`));
