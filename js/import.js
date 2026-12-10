/* Impor soal: baca teks dari file .docx (tanpa library) dan ubah menjadi daftar soal */
async function docxText(file){
 const b=new Uint8Array(await file.arrayBuffer()),v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 let e=b.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;
 if(e<0)throw new Error('bukan file zip');
 let n=v.getUint16(e+10,true),p=v.getUint32(e+16,true);
 while(n--){
  const meth=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
  if(new TextDecoder().decode(b.subarray(p+46,p+46+nl))==='word/document.xml'){
   const s=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true),d=b.subarray(s,s+cs);
   const raw=meth===0?d:await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
   const xml=new TextDecoder().decode(raw);
   return (xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g)||[]).map(q=>[...q.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:br\/>|<w:tab\/>/g)].map(m=>m[1]!==undefined?m[1]:m[0]==='<w:br/>'?'\n':' ').join('').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&')).join('\n');
  }
  p+=46+nl+xl+cl;
 }
 throw new Error('document.xml tidak ditemukan');
}
function parseQs(t){
 const out=[];let c=null,miss=0;
 const mkQ=()=>({q:'',opts:['','','',''],ans:0,exp:'',w:1});
 const flush=()=>{if(c&&c.q.trim()){if(!c.k)miss++;delete c.k;out.push(c)}c=null};
 t.split('\n').map(s=>s.trim()).filter(Boolean).forEach(l=>{
  let m;
  if(m=l.match(/^([A-D])[.)]\s*(.+)/i)){if(!c)c=mkQ();c.opts['ABCD'.indexOf(m[1].toUpperCase())]=m[2]}
  else if(m=l.match(/^(?:jawaban|kunci)\s*[:=]\s*([A-D])/i)){if(c){c.ans='ABCD'.indexOf(m[1].toUpperCase());c.k=1}}
  else if(m=l.match(/^pembahasan\s*:\s*(.+)/i)){if(c)c.exp=m[1]}
  else if(m=l.match(/^bobot\s*:\s*([\d.,]+)/i)){if(c)c.w=parseFloat(m[1].replace(',','.'))||1}
  else{if(c&&(c.opts.some(Boolean)||c.k))flush();if(!c)c=mkQ();c.q+=(c.q?' ':'')+l.replace(/^\d+[.)]\s*/,'')}
 });
 flush();return{qs:out,miss};
}
