const U=guard('siswa');
let tab='ujian',E,A,K,cur=0,tm,run=false;
const myRes=()=>DB.get('results',[]).filter(r=>r.userId===U.id);
const state=e=>{const n=Date.now();return e.open&&n<e.open?'Dibuka '+fmt(e.open):e.close&&n>e.close?'Sudah ditutup':''};

function showHome(){
 clearInterval(tm);run=false;$('#exam').hidden=true;$('#main').hidden=false;
 const rs=myRes(),ex=DB.get('exams',[]).filter(e=>e.active);
 const T=(k,l)=>`<button class="tab ${tab==k?'on':''}" onclick="tab='${k}';showHome()">${l}</button>`;
 let h=`<div class="tabs">${T('ujian','Ujian')}${T('riwayat','Riwayat nilai')}${T('profil','Profil')}</div>`;
 if(tab=='ujian'){
  const avg=rs.length?Math.round(rs.reduce((a,r)=>a+r.score,0)/rs.length):0;
  h+=`<div class="stats"><div><b>${ex.length}</b>Ujian aktif</div><div><b>${rs.length}</b>Sudah dikerjakan</div><div><b>${avg}</b>Rata-rata nilai</div></div><div class="grid">`+(ex.map(e=>{
   const d=rs.find(r=>r.examId===e.id),at=DB.get('att_'+U.id+'_'+e.id),st=state(e);
   return `<div class="card">${e.token?'<span class="badge">Perlu token</span> ':''}<h3>${esc(e.title)}</h3><p class="mu">${esc(e.subject)}, ${e.questions.length} soal, ${e.duration} menit, KKM ${e.kkm??70}</p>${st?`<p class="mu">${st}</p>`:''}${d?`<p>Nilai Anda: <b>${d.score}</b> <span class="badge ${d.pass?'ok':'bad'}">${d.pass?'Lulus':'Belum lulus'}</span></p>`:''}<button class="btn" ${d||st?'disabled':''} onclick="start('${e.id}')">${d?'Sudah dikerjakan':at?'Lanjutkan ujian':'Mulai ujian'}</button></div>`}).join('')||'<p class="mu">Belum ada ujian aktif. Hubungi guru Anda.</p>')+'</div>';
 }else if(tab=='riwayat'){
  h+=`<div class="card scroll"><table><tr><th>Ujian</th><th>Nilai</th><th>Status</th><th>Benar</th><th>Tanggal</th><th></th></tr>${rs.map(r=>`<tr><td>${esc(r.examTitle)}</td><td><b>${r.score}</b></td><td><span class="badge ${r.pass?'ok':'bad'}">${r.pass?'Lulus':'Belum lulus'}</span></td><td>${r.correct}/${r.total}${r.maxPoints!==undefined?` (${r.points}/${r.maxPoints} poin)`:''}</td><td>${fmt(r.date)}</td><td><button class="btn ghost sm" onclick="review('${r.id}')">Pembahasan</button></td></tr>`).join('')||'<tr><td colspan="6" class="mu">Belum ada riwayat. Kerjakan ujian pertama Anda.</td></tr>'}</table></div>`;
 }else h+=profileHTML();
 $('#main').innerHTML=h;
}
function start(id){
 const e=DB.get('exams',[]).find(x=>x.id===id);K='att_'+U.id+'_'+id;
 if(state(e))return toast(state(e));
 let a=DB.get(K);
 if(!a){
  if(e.token){const t=prompt('Masukkan token ujian:');if(t===null)return;if(t.trim().toLowerCase()!==e.token.toLowerCase())return toast('Token salah')}
  const o=e.questions.map((_,i)=>i);if(e.shuffle)o.sort(()=>Math.random()-.5);
  a={start:Date.now(),order:o,ans:{},flag:{},warn:0};DB.set(K,a);
 }
 E=e;A=a;cur=0;run=true;$('#main').hidden=true;$('#exam').hidden=false;
 draw();clearInterval(tm);tm=setInterval(tick,1000);tick();
}
document.addEventListener('visibilitychange',()=>{
 if(!run||!document.hidden)return;
 A.warn=(A.warn||0)+1;DB.set(K,A);const m=E.maxWarn||0;
 if(m&&A.warn>=m){toast('Terlalu sering meninggalkan halaman ujian');submit(true)}
 else toast('Peringatan: jangan meninggalkan halaman ujian'+(m?` (${A.warn}/${m})`:''));
});
function tick(){
 const s=Math.max(0,Math.round((A.start+E.duration*6e4-Date.now())/1e3)),t=$('#tm');
 const tb=$('#tb');if(tb)tb.style.width=(s/(E.duration*60)*100)+'%';
 if(t){t.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');t.classList.toggle('warn',s<60)}
 if(s<=0&&run){toast('Waktu habis. Jawaban dikirim otomatis.');submit(true)}
}
function pick(qi,i){A.ans[qi]=i;DB.set(K,A);draw()}
function flag(qi){A.flag[qi]=!A.flag[qi];DB.set(K,A);draw()}
function go(n){cur=n;draw(1)}
function draw(a){
 const qi=A.order[cur],q=E.questions[qi],n=A.order.length,done=A.order.filter(i=>A.ans[i]!==undefined).length;
 $('#exam').innerHTML=`<div class="top"><b>${esc(E.title)}</b><span class="timer" id="tm"></span><div class="tbar"><i id="tb"></i></div></div>
 <div class="wrap exam"><div class="card qcard ${a?'slide':''}"><p class="mu">Soal ${cur+1} dari ${n}, terjawab ${done}, bobot ${q.w??1}</p><h3>${esc(q.q)}</h3>
 ${q.opts.map((o,i)=>`<label class="opt ${A.ans[qi]===i?'sel':''}"><input type="radio" name="o" ${A.ans[qi]===i?'checked':''} onchange="pick(${qi},${i})"><span><b>${'ABCD'[i]}.</b> ${esc(o)}</span></label>`).join('')}
 <div class="row"><button class="btn ghost" ${cur?'':'disabled'} onclick="go(${cur-1})">Sebelumnya</button>
 <button class="btn ghost" onclick="flag(${qi})">${A.flag[qi]?'Hapus tanda':'Tandai ragu-ragu'}</button>
 ${cur<n-1?`<button class="btn" onclick="go(${cur+1})">Selanjutnya</button>`:`<button class="btn" onclick="submit()">Kirim jawaban</button>`}</div></div>
 <aside class="card"><b>Navigasi soal</b><div class="nav" style="margin-top:10px">${A.order.map((x,i)=>`<button class="${A.ans[x]!==undefined?'ans':''} ${A.flag[x]?'fl':''} ${i===cur?'cur':''}" onclick="go(${i})">${i+1}</button>`).join('')}</div>
 <p class="mu">Warna penuh: sudah dijawab. Garis kuning: ragu-ragu.</p><button class="btn" style="width:100%" onclick="submit()">Kirim jawaban</button></aside></div>`;
 tick();
}
function submit(force){
 if(!run)return;
 const un=A.order.filter(i=>A.ans[i]===undefined).length,fl=A.order.filter(i=>A.flag[i]).length;
 if(!force&&!confirm(`${un?`Masih ada ${un} soal belum dijawab. `:''}${fl?`${fl} soal masih ditandai ragu-ragu. `:''}Kirim jawaban sekarang?`))return;
 run=false;clearInterval(tm);
 let c=0,pt=0,mx=0;E.questions.forEach((q,i)=>{const w=q.w??1;mx+=w;if(A.ans[i]===q.ans){c++;pt+=w}});
 const t=E.questions.length,sc=Math.round(pt/mx*100),r={id:uid(),examId:E.id,examTitle:E.title,userId:U.id,userName:U.name,correct:c,total:t,points:pt,maxPoints:mx,score:sc,pass:sc>=(E.kkm??70),ans:A.ans,order:A.order,warn:A.warn||0,date:Date.now()};
 const rs=DB.get('results',[]);rs.push(r);DB.set('results',rs);DB.del(K);
 $('#exam').innerHTML=`<div class="wrap" style="max-width:480px;text-align:center"><div class="card"><p class="mu">${esc(E.title)}</p><div class="score">${sc}</div><span class="badge ${r.pass?'ok':'bad'}">${r.pass?'Lulus':'Belum lulus'} (KKM ${E.kkm??70})</span><p>${c} benar dari ${t} soal, poin ${pt} dari ${mx}</p><div class="row" style="justify-content:center">${E.review!==false?`<button class="btn" onclick="review('${r.id}')">Lihat pembahasan</button>`:''}<button class="btn ghost" onclick="tab='riwayat';showHome()">Riwayat nilai</button></div></div></div>`;
 if(r.pass)confetti();
}
function review(rid){
 const r=DB.get('results',[]).find(x=>x.id===rid),e=DB.get('exams',[]).find(x=>x.id===r.examId);
 if(!e||e.review===false)return toast('Pembahasan tidak tersedia untuk ujian ini');
 $('#exam').hidden=true;$('#main').hidden=false;
 $('#main').innerHTML=`<button class="btn ghost" onclick="tab='riwayat';showHome()">Kembali</button><h2 style="margin-top:12px">Pembahasan: ${esc(e.title)}</h2>`+r.order.map((qi,n)=>{
  const q=e.questions[qi];if(!q)return'';const a=r.ans[qi];
  return `<div class="card"><p class="mu">Soal ${n+1}: ${a===undefined?'tidak dijawab':a===q.ans?'benar':'salah'}, bobot ${q.w??1}</p><h3>${esc(q.q)}</h3>${q.opts.map((o,i)=>`<div class="opt ${i===q.ans?'ok':i===a?'bad':''}"><b>${'ABCD'[i]}.</b> ${esc(o)}</div>`).join('')}${q.exp?`<p><b>Pembahasan:</b> ${esc(q.exp)}</p>`:''}</div>`}).join('');
}
showHome();
