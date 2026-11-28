import fs from 'fs'; import * as cheerio from 'cheerio'; import {Resvg} from '@resvg/resvg-js';
const PAL={white:'#FFFFFF',black:'#111111',red:'#D32F2F',orange:'#FF9A2E',yellow:'#FBC02D',green:'#2E9B4F',dgreen:'#0A5C36',blue:'#1A4FA0',sky:'#6EC1E4'};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const PR=Object.entries(PAL).map(([k,v])=>[k,rgb(v)]);
const NAMED={white:'#ffffff',black:'#000000',red:'#ff0000',blue:'#0000ff',green:'#008000',yellow:'#ffff00'};
const near=(r,g,b)=>{let best,bd=1e9;for(const[k,[R,G,B]]of PR){const d=2*(r-R)**2+4*(g-G)**2+3*(b-B)**2;if(d<bd){bd=d;best=k}}return best};
function nearHex(h){h=h.trim().toLowerCase();if(NAMED[h])h=NAMED[h];if(!h.startsWith('#'))return null;if(h.length==4)h='#'+[...h.slice(1)].map(c=>c+c).join('');if(h.length!=7)return null;const[r,g,b]=rgb(h);return near(r,g,b)}
const C=`in India|cn China|us United States|id Indonesia|pk Pakistan|ng Nigeria|br Brazil|bd Bangladesh|ru Russia|et Ethiopia|mx Mexico|jp Japan|eg Egypt|ph Philippines|cd DR Congo|vn Vietnam|ir Iran|tr Türkiye|de Germany|th Thailand|tz Tanzania|gb United Kingdom|fr France|za South Africa|it Italy|ke Kenya|mm Myanmar|co Colombia|kr South Korea|ug Uganda|sd Sudan|es Spain|dz Algeria|iq Iraq|ar Argentina|af Afghanistan|ye Yemen|ca Canada|pl Poland|ma Morocco|ao Angola|ua Ukraine|uz Uzbekistan|mz Mozambique|gh Ghana|pe Peru|my Malaysia|sa Saudi Arabia|mg Madagascar|ci Côte d'Ivoire`.split('|').map(s=>[s.slice(0,2),s.slice(3)]);
const prop=($,el,name,def)=>{let e=el;while(e&&e.type==='tag'){const st=$(e).attr('style');if(st){const m=st.match(new RegExp('(?:^|;)\\s*'+name+'\\s*:\\s*([^;]+)'));if(m)return m[1].trim()}const a=$(e).attr(name);if(a!=null)return a.trim();e=e.parent}return def};
const out=[];
for(const[code,name]of C){
 const svg=fs.readFileSync(`node_modules/flag-icons/flags/4x3/${code}.svg`,'utf8');
 const img=new Resvg(svg,{fitTo:{mode:'width',value:96}}).render();const px=img.pixels;const cnt={};let tot=0;
 for(let i=0;i<px.length;i+=4){if(px[i+3]<128)continue;const k=near(px[i],px[i+1],px[i+2]);cnt[k]=(cnt[k]||0)+1;tot++}
 const ranked=Object.entries(cnt).map(([k,v])=>[k,v/tot]).sort((a,b)=>b[1]-a[1]);
 let regs=ranked.filter(([,s])=>s>=0.04).slice(0,6).map(([k])=>k);if(regs.length<2)regs=ranked.slice(0,2).map(([k])=>k);
 const $=cheerio.load(svg,{xmlMode:true});
 $('path,rect,circle,ellipse,polygon,polyline').each((_,el)=>{
  if($(el).parents('clipPath,mask').length)return;
  const fill=prop($,el,'fill','black'),stroke=prop($,el,'stroke','none');
  let k=null,mode;
  if(!/none|url/.test(fill)){k=nearHex(fill);mode='fill'}else if(!/none|url/.test(stroke)){k=nearHex(stroke);mode='stroke'}
  if(!k||!regs.includes(k))return;
  const st=($(el).attr('style')||'').replace(/(?:^|;)\s*(fill|stroke)\s*:[^;]+/g,'').replace(/^;/,'');
  $(el).attr('style',(st?st+';':'')+`${mode}:var(--c-${k})`).attr('data-r',k);
 });
 const root=$('svg');out.push({code,name,vb:root.attr('viewBox')||'0 0 640 480',svg:root.html(),regions:regs});
 console.log(code,regs.join(','));
}
fs.writeFileSync('src/flags.js','export const PALETTE='+JSON.stringify(PAL)+';\nexport const FLAGS='+JSON.stringify(out)+';\n');
