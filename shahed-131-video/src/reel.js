// node reel.js <pasta_scratch> <saida> [quadros,separados]  (WK=i/n divide o trabalho)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const[,,S,O,ONLY]=process.argv;const N=S+'/fonts/node_modules/';
const tj=require(N+'topojson-client'),W=JSON.parse(fs.readFileSync(S+'/geo/world-atlas-2.0.2/package/countries-10m.json')),U=JSON.parse(fs.readFileSync(S+'/geo/us-atlas-3.0.1/package/states-10m.json'));
const inb=p=>{const b=[1e9,1e9,-1e9,-1e9];p[0].forEach(c=>{b[0]=Math.min(b[0],c[0]);b[1]=Math.min(b[1],c[1]);b[2]=Math.max(b[2],c[0]);b[3]=Math.max(b[3],c[1])});return b[2]>-112&&b[0]<-55&&b[3]>4&&b[1]<52&&(b[2]-b[0])*(b[3]-b[1])>.002};
const pol=G=>({type:'MultiPolygon',coordinates:(G.type==='Polygon'?[G.coordinates]:G.coordinates).filter(inb).map(p=>p.map(r=>r.filter((c,i)=>i===0||i===r.length-1||Math.hypot(c[0]-r[Math.max(0,i-1)][0],c[1]-r[Math.max(0,i-1)][1])>.004).map(c=>[+c[0].toFixed(3),+c[1].toFixed(3)])).filter(r=>r.length>3))});
const G=W.objects.countries.geometries,nm=n=>G.filter(x=>x.properties.name===n);
const geo={cuba:pol(tj.merge(W,nm('Cuba'))),us:pol(tj.merge(W,nm('United States of America'))),land:pol(tj.merge(W,G.filter(x=>x.properties.name!=='Cuba'))),bord:{type:'MultiLineString',coordinates:tj.mesh(U,U.objects.states,(a,b)=>a!==b).coordinates.concat(tj.mesh(W,W.objects.countries,(a,b)=>a!==b).coordinates).filter(l=>l.some(c=>c[0]>-105&&c[0]<-55&&c[1]>5&&c[1]<50))}};
const ff=(n,w,p)=>`@font-face{font-family:${n};font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(N+p).toString('base64')})}`;
(async()=>{let h=fs.readFileSync(path.join(__dirname,'reel.html'),'utf8').replace('FONTS',()=>ff('SE',400,'@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2')+[400,500].map(w=>ff('MO',w,`@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-${w}-normal.woff2`)).join('')).replace('<script>D3<',()=>'<script>'+fs.readFileSync(S+'/d3geo.js','utf8')+';const PXM=199;<').replace('GEODATA',()=>JSON.stringify(geo));
fs.mkdirSync(O,{recursive:true});const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('http://x.local/**',r=>r.fulfill({path:S+'/da/'+path.basename(r.request().url()),headers:{'access-control-allow-origin':'*'}}));await p.setContent(h);
const n=fs.readdirSync(S+'/da').length;await p.evaluate(n=>load(n),n);
const[i,k]=(process.env.WK||'0/1').split('/').map(Number);const L=ONLY?ONLY.split(',').map(Number):[...Array(600).keys()].filter(f=>f%k===i);
for(const f of L){await p.evaluate(t=>draw(t),f/30);await p.screenshot({path:`${O}/${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:96})}await b.close()})()
