// All identifiers, field layouts and measurements below are generated from scratch.
// This module never reads user workbooks or previously exported observations.
function generateDemo(){
 let seed=197731;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 const rows=[],traits=['YIELD.KG','HEIGHT.CM','LOD','DEH','VIG'];
 const sites=['Demo Site North','Demo Site Central','Demo Site South'];
 const round=x=>Math.round(x*100)/100;
 sites.forEach((location,site)=>{for(let trialIndex=0;trialIndex<2;trialIndex++){
 const trial=`DEMO_WHEAT_${trialIndex===0?'EARLY':'ADVANCED'}_${site+1}`;
 for(let row=1;row<=12;row++)for(let c=1;c<=8;c++){
 const id=rows.length+1,col=c+trialIndex*10,index=(row-1)*8+c-1;
 const check=index%8===0||index%8===4;
 const genotype=check?(index%8===0?'TBIO_DEMO_CHECK_A':'BIOTRIGO_DEMO_CHECK_B'):'DEMO_LINE_'+String((index%48)+1).padStart(3,'0');
 const genetic=check?(index%8===0?0:110):350*Math.sin((index%48)*1.53);
 const yieldValue=round(4300+site*380+trialIndex*210+genetic+row*22+c*17+(rand()-.5)*750);
 const lost=id%89===0;
 rows.push({id,location,trial,row,col,genotype,plot:String(1000+id),block:String(Math.ceil(row/3)),gid:'DEMO_GID_'+genotype,lost,values:{'YIELD.KG':id%61===0?null:yieldValue,'HEIGHT.CM':round(74+site*3+(rand()-.5)*18),LOD:id%29===0?null:Math.floor(rand()*5),'DEH':Math.round(74+trialIndex*3+rand()*12),VIG:1+Math.floor(rand()*5)}});
 }
 }});
 return {name:'synthetic-wheat-demo.xlsx',sheet:'Observations',synthetic:true,traits,warnings:[],rows};
}
module.exports={generateDemo};
