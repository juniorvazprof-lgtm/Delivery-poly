// node overlay.js <pasta_quadros> <pasta_saida> <pasta_fontes>
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const[,,F,O,FN]=process.argv;
(async()=>{const an={};for(const i of[1,2,3]){const p=`${F}/anchors${i}.json`;if(fs.existsSync(p))Object.assign(an,JSON.parse(fs.readFileSync(p)))}
const fc=[500,700].map(w=>`@font-face{font-family:BC;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`${FN}/barlow-condensed-latin-${w}-normal.woff2`).toString('base64')})}`).join('');
let h=fs.readFileSync(path.join(__dirname,'overlay.html'),'utf8').replace('FONTS',()=>fc).replace('ANCHORS',()=>JSON.stringify(an));fs.mkdirSync(O,{recursive:true});
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1920,height:1080}});await p.setContent(h);await p.evaluate(()=>Promise.all([document.fonts.load('500 20px BC'),document.fonts.load('700 20px BC')]));
const L=process.env.ONLY?process.env.ONLY.split(',').map(Number):[...Array(120).keys()];
for(const f of L){await p.evaluate(f=>draw(f),f);await p.screenshot({path:`${O}/${String(f).padStart(4,'0')}.png`,omitBackground:true})}await b.close()})()
