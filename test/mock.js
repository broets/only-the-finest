// Stand-in for Firebase's REST and streaming API, plus the page itself.
const http=require('http'),fs=require('fs'),G=require('../engine.js');let db={},subs=[],down=false;
http.createServer((q,s)=>{const u=new URL(q.url,'http://x');s.setHeader('Access-Control-Allow-Origin','*');s.setHeader('Access-Control-Allow-Methods','PATCH,GET');s.setHeader('Access-Control-Allow-Headers','*');
if(q.method==='OPTIONS')return s.end();if(u.pathname==='/_down'){down=u.search==='?1';if(down){subs.forEach(x=>x.s.destroy());subs=[]}return s.end()}if(u.pathname==='/_db')return s.end(JSON.stringify(db));
if(u.pathname==='/sw.js'){s.setHeader('content-type','text/javascript');return s.end(fs.readFileSync(__dirname+'/../sw.js'))}const sub=u.pathname.match(/^\/rooms\/(\w+)((?:\/\w+)+)\.json$/);if(sub){if(down)return s.destroy();let v=db[sub[1]];for(const k of sub[2].split('/').filter(Boolean))v=v==null?null:v[k];return s.end(JSON.stringify(v===undefined?null:v))}const m=u.pathname.match(/^\/rooms\/(\w+)\.json$/);if(!m){s.setHeader('content-type','text/html');return s.end(fs.readFileSync(__dirname+'/../index.html'))}
if(down)return s.destroy();const r=m[1];
if(q.method==='PATCH'){let b='';q.on('data',d=>b+=d).on('end',()=>{const d=JSON.parse(b);db[r]=G.patch(db[r]||{},'',d);subs.filter(x=>x.r===r).forEach(x=>x.s.write(`event: patch\ndata: ${JSON.stringify({path:'/',data:d})}\n\n`));s.end(b)});return}
s.setHeader('content-type','text/event-stream');s.write(`event: put\ndata: ${JSON.stringify({path:'/',data:db[r]||null})}\n\n`);subs.push({r,s})}).listen(8123);
