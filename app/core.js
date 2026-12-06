(function(global){
const ID_FIELDS=new Set(['Trial','Location','ID','Observation id','Type','FEID','Plot','GID','Genotype','Entry code','Block','Row','Column','Lost']);
const REQUIRED=['Trial','Location','Genotype','Row','Column'];
const isCheck=g=>/TBIO|BIOTRIGO/i.test(String(g));
function numeric(value){
 if(value==null||String(value).trim()==='')return null;
 if(typeof value==='number')return Number.isFinite(value)?value:null;
 let s=String(value).trim();if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');
 const n=Number(s);return Number.isFinite(n)?n:null;
}
function normalize(matrix){
 const first=matrix.findIndex(r=>r.some(v=>String(v??'').trim()));if(first<0)throw Error('The worksheet is empty.');
 const aliases={'entity name':'Trial','name':'Genotype','plot name':'Plot','disc':'Lost','disc (lost)':'Lost'};
 const rawHeaders=matrix[first].map(v=>String(v??'').trim());
 const headers=rawHeaders.map(h=>aliases[h.toLowerCase()]||[...ID_FIELDS].find(id=>id.toLowerCase()===h.toLowerCase())||h);
 const headerCounts=new Map();headers.filter(Boolean).forEach(h=>headerCounts.set(h,(headerCounts.get(h)||0)+1));
 const duplicates=[...headerCounts].filter(([h,n])=>n>1&&h!=='FEID').map(([h])=>h);
 if(duplicates.length)throw Error('Duplicate worksheet headers: '+duplicates.join(', ')+'.');
 const missing=REQUIRED.filter(h=>!headers.includes(h));if(missing.length)throw Error('Missing required columns: '+missing.join(', ')+'.');
 const discIndex=rawHeaders.findIndex(h=>/^disc(?:\s*\(lost\))?$/i.test(h));
 const candidates=(discIndex>=0?headers.slice(discIndex+1):headers).filter(h=>h&&!ID_FIELDS.has(h));
 const traits=discIndex>=0?candidates:candidates.filter(h=>matrix.slice(first+1).some(r=>numeric(r[headers.indexOf(h)])!==null));
 if(!traits.length)throw Error(discIndex>=0?'There are no trait columns after DISC (Lost).':'There are no numeric trait observations in this worksheet.');
 const rows=[],warnings=[],seen=new Set();let rejected=0,invalid=0;
 for(let i=first+1;i<matrix.length;i++){
 const raw=matrix[i];if(!raw.some(v=>String(v??'').trim()))continue;
 const o=Object.fromEntries(headers.map((h,j)=>[h,raw[j]]));
 const row=numeric(o.Row),col=numeric(o.Column);
 if(!String(o.Trial??'').trim()||!String(o.Location??'').trim()||!String(o.Genotype??'').trim()||row===null||col===null||!Number.isInteger(row)||!Number.isInteger(col)){rejected++;continue;}
 const location=String(o.Location).trim(),trial=String(o.Trial).trim();const key=JSON.stringify([location,trial,row,col]);
 if(seen.has(key))throw Error('Duplicate coordinates within the same trial: '+location+' / '+trial+' / Row '+row+' / Column '+col+'. Correct the source data to avoid overlapping plots.');seen.add(key);
 const values=Object.fromEntries(traits.map(t=>{const v=numeric(o[t]);if(v===null&&String(o[t]??'').trim())invalid++;return [t,v]}));
 rows.push({id:i,location,trial,row,col,genotype:String(o.Genotype).trim(),plot:String(o.Plot??''),block:String(o.Block??''),gid:String(o.GID??''),lost:['1','true','sim','yes'].includes(String(o.Lost??'').trim().toLowerCase()),values});
 }
 if(!rows.length)throw Error('No plots have valid identifiers and integer field coordinates.');
 if(rejected)warnings.push(rejected+' rows without valid identifiers or field coordinates were skipped.');
 if(invalid)warnings.push(invalid+' non-numeric trait values were treated as missing.');
 return {rows,traits,warnings};
}
const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
function ranking(rows,trait,reference='all'){
 const usable=rows.filter(r=>!r.lost&&r.values[trait]!==null),envs=new Map();
 usable.forEach(r=>{const k=JSON.stringify([r.location,r.trial]);if(!envs.has(k))envs.set(k,[]);envs.get(k).push(r)});
 const genos=new Map();
 envs.forEach(rs=>{const refs=rs.filter(r=>reference==='all'?isCheck(r.genotype):r.genotype===reference);const baseline=mean(refs.map(r=>r.values[trait]));
 const groups=new Map();rs.forEach(r=>{if(!groups.has(r.genotype))groups.set(r.genotype,[]);groups.get(r.genotype).push(r.values[trait])});
 groups.forEach((vs,g)=>{if(!genos.has(g))genos.set(g,{genotype:g,check:isCheck(g),values:[],ratios:[],n:0});const item=genos.get(g);item.values.push(mean(vs));item.n+=vs.length;if(baseline!==null&&baseline!==0)item.ratios.push(mean(vs)/baseline)});
 });
 return [...genos.values()].map(g=>({...g,value:mean(g.values),gain:g.ratios.length?mean(g.ratios)-1:null,coverage:g.ratios.length,environments:g.values.length,spread:g.ratios.length>1?Math.sqrt(mean(g.ratios.map(x=>(x-mean(g.ratios))**2)))*100:null})).sort((a,b)=>(b.gain??-Infinity)-(a.gain??-Infinity)||b.value-a.value);
}
function heatColor(value,lo,hi,inverted=false){
 if(value===null||!Number.isFinite(value))return '#e9eef0';
 let t=hi===lo?.5:Math.max(0,Math.min(1,(value-lo)/(hi-lo)));
 if(inverted)t=1-t;
 const stops=[[215,48,39],[253,174,97],[255,224,102],[116,196,118],[0,117,62]];
 const scaled=t*(stops.length-1),i=Math.min(stops.length-2,Math.floor(scaled)),f=scaled-i;
 return 'rgb('+stops[i].map((n,j)=>Math.round(n+(stops[i+1][j]-n)*f)).join(',')+')';
}
// Descriptive first-order plane, not a spatial error model.
function spatialTrend(rows,trait){
 const points=rows.filter(r=>!r.lost&&Number.isFinite(r.row)&&Number.isFinite(r.col)&&Number.isFinite(r.values?.[trait]));
 const n=points.length;
 if(n<6)return {n,reason:'few'};
 const avg=(get)=>points.reduce((s,r)=>s+get(r)/n,0);
 const rowMean=avg(r=>r.row),colMean=avg(r=>r.col),valueMean=avg(r=>r.values[trait]);
 let rr=0,cc=0,rc=0,ry=0,cy=0,yy=0;
 for(const p of points){
  const r=p.row-rowMean,c=p.col-colMean,y=p.values[trait]-valueMean;
  rr+=r*r;cc+=c*c;rc+=r*c;ry+=r*y;cy+=c*y;yy+=y*y;
 }
 if(!Number.isFinite(yy)||!Number.isFinite(rr)||!Number.isFinite(cc))return {n,reason:'numeric'};
 if(points.every(p=>p.values[trait]===points[0].values[trait]))return {n,reason:'flat'};
 const sr=Math.sqrt(rr),sc=Math.sqrt(cc);
 if(!sr||!sc)return {n,reason:'geometry'};
 const rho=rc/sr/sc,det=1-rho*rho;
 if(!(det>1e-10))return {n,reason:'geometry'};
 const ur=ry/sr,uc=cy/sc;
 const rowSlope=(ur-rho*uc)/det/sr,colSlope=(uc-rho*ur)/det/sc;
 const r2=(rowSlope*ry+colSlope*cy)/yy;
 if(![rowSlope,colSlope,r2].every(Number.isFinite))return {n,reason:'numeric'};
 return {n,rowSlope,colSlope,r2:Math.max(0,Math.min(1,r2))};
}
function blockOutlines(rows){
 const coords=new Map(),edges=new Map();
 const key=(r,c)=>r+':'+c;
 let hasBlocks=false,overlap=false;
 for(const p of rows){
  const b=String(p.block??'').trim(),k=key(p.row,p.col);
  hasBlocks ||= Boolean(b);
  if(coords.has(k))overlap=true;
  coords.set(k,b?JSON.stringify([p.location,p.trial,b]):null);
 }
 if(!hasBlocks||overlap)return {edges:[],hasBlocks,overlap};
 const edge=(axis,line,start)=>edges.set(axis+':'+line+':'+start,{axis,line,start,end:start+1});
 for(const {row:r,col:c} of rows){
  const b=coords.get(key(r,c));
  if(!b)continue;
  if(coords.get(key(r-1,c))!==b)edge('h',r,c);
  if(coords.get(key(r+1,c))!==b)edge('h',r+1,c);
  if(coords.get(key(r,c-1))!==b)edge('v',c,r);
  if(coords.get(key(r,c+1))!==b)edge('v',c+1,r);
 }
 const merged=[];
 for(const e of [...edges.values()].sort((a,b)=>a.axis.localeCompare(b.axis)||a.line-b.line||a.start-b.start)){
  const last=merged.at(-1);
  if(last&&last.axis===e.axis&&last.line===e.line&&last.end===e.start)last.end=e.end;
  else merged.push(e);
 }
 return {edges:merged,hasBlocks,overlap};
}
function blockComparisonIndex(rows,trait){
 const blocks=new Map(),blockKey=p=>JSON.stringify([p.location,p.trial,String(p.block??'').trim()]);
 const genotypeKey=p=>String(p.gid??'').trim()?'gid:'+String(p.gid).trim():'name:'+p.genotype;
 for(const p of rows){
  if(!String(p.block??'').trim())continue;
  const scope=blockKey(p),g=genotypeKey(p);
  if(!blocks.has(scope))blocks.set(scope,new Map());
  const map=blocks.get(scope);
  if(!map.has(g))map.set(g,{name:p.genotype,sum:0,n:0,check:false});
  const cell=map.get(g);cell.check ||= isCheck(p.genotype);
  const value=p.values?.[trait];
  if(!p.lost&&Number.isFinite(value)){cell.sum+=value;cell.n++}
 }
 const checks=new Map([...blocks].map(([k,m])=>[k,[...m].filter(([,v])=>v.check).sort((a,b)=>a[1].name.localeCompare(b[1].name))]));
 return p=>{
  if(!p||!String(p.block??'').trim())return {reason:'block',items:[]};
  const key=blockKey(p),refs=checks.get(key)??[],target=blocks.get(key)?.get(genotypeKey(p));
  if(!refs.length)return {reason:'checks',items:[]};
  const avg=target?.n?target.sum/target.n:null;
  return {n:target?.n??0,items:refs.map(([id,c])=>{
   const divisor=c.n?c.sum/c.n:null;
   const value=avg!==null&&divisor!==null&&divisor!==0?avg/divisor:null;
   return {id,name:c.name,ratio:Number.isFinite(value)?value:null};
  })};
 };
}
const searchKey=value=>String(value??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function findGenotype(rows,query){
 const q=searchKey(query);
 if(!q)return [];
 const exact=rows.filter(p=>searchKey(p.genotype)===q);
 return (exact.length?exact:rows.filter(p=>searchKey(p.genotype).includes(q))).slice().sort((a,b)=>a.row-b.row||a.col-b.col);
}
global.WheatCore={normalize,numeric,isCheck,ranking,mean,heatColor,spatialTrend,blockOutlines,blockComparisonIndex,findGenotype};
})(typeof window==='undefined'?globalThis:window);
