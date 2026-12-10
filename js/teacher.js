const U=guard('guru');
let tab='ringkasan',ED=null,filter='';
const all=()=>DB.get('exams',[]),mine=()=>all().filter(e=>e.teacherId===U.id);
const blankQ=()=>({q:'',opts:['','','',''],ans:0,exp:'',w:1});
const blank=()=>({id:'',title:'',subject:'',duration:30,kkm:70,token:'',open:0,close:0,maxWarn:3,active:true,shuffle:true,review:true,questions:[blankQ()]});
const loc=t=>t?new Date(t-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16):'';
const myRes=()=>DB.get('results',[]).filter(r=>mine().some(e=>e.id===r.examId));
const rows=()=>myRes().filter(r=>!filter||r.examId===filter);
const users=()=>DB.get('users',[]).filter(u=>u.role==='siswa');
const avgOf=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0;

function view(){
 ED=null;$('#main').removeAttribute('data-still');
 const T=(k,l)=>`<button class="tab ${tab==k?'on':''}" onclick="tab='${k}';view()">${l}</button>`;
 $('#main').innerHTML=`<div class="tabs">${T('ringkasan','Ringkasan')}${T('ujian','Ujian')}${T('hasil','Hasil dan analisis')}${T('siswa','Siswa')}${T('profil','Profil')}</div>`+
  {ringkasan:summary,ujian:list,hasil:results,siswa:students,profil:profileHTML}[tab]();
}
function summary(){
 const rs=myRes(),ex=mine();
 return `<div class="stats"><div><b>${ex.length}</b>Ujian dibuat</div><div><b>${ex.filter(e=>e.active).length}</b>Ujian aktif</div><div><b>${users().length}</b>Siswa terdaftar</div><div><b>${rs.length}</b>Jawaban masuk</div><div><b>${avgOf(rs.map(r=>r.score))}</b>Rata-rata nilai</div><div><b>${rs.length?Math.round(rs.filter(r=>r.pass).length/rs.length*100):0}%</b>Tingkat kelulusan</div></div>
 <div class="card scroll"><h3>Pengumpulan terbaru</h3><table><tr><th>Siswa</th><th>Ujian</th><th>Nilai</th><th>Waktu</th></tr>${rs.slice(-5).reverse().map(r=>`<tr><td>${esc(r.userName)}</td><td>${esc(r.examTitle)}</td><td><b>${r.score}</b></td><td>${fmt(r.date)}</td></tr>`).join('')||'<tr><td colspan="4" class="mu">Belum ada pengumpulan.</td></tr>'}</table></div>`;
}
function list(){
 const ex=mine();
 return `<div class="row" style="margin:0 0 14px"><span class="mu">${ex.length} ujian</span><button class="btn" onclick="edit('')">Buat ujian baru</button></div><div class="grid">`+
 (ex.map(e=>`<div class="card"><span class="badge ${e.active?'on':''}">${e.active?'Aktif':'Nonaktif'}</span>${e.token?` <span class="badge">Token: ${esc(e.token)}</span>`:''}<h3>${esc(e.title)}</h3><p class="mu">${esc(e.subject)}, ${e.questions.length} soal, total bobot ${e.questions.reduce((a,q)=>a+(q.w??1),0)}, ${e.duration} menit, KKM ${e.kkm??70}</p>${e.open||e.close?`<p class="mu">Jadwal: ${e.open?fmt(e.open):'bebas'} sampai ${e.close?fmt(e.close):'bebas'}</p>`:''}
 <div class="row"><button class="btn ghost sm" onclick="edit('${e.id}')">Edit</button><button class="btn ghost sm" onclick="dup('${e.id}')">Duplikat</button><button class="btn ghost sm" onclick="toggle('${e.id}')">${e.active?'Nonaktifkan':'Aktifkan'}</button><button class="btn ghost sm del" onclick="remove('${e.id}')">Hapus</button></div></div>`).join('')||'<p class="mu">Belum ada ujian. Mulai dengan membuat ujian baru.</p>')+'</div>';
}
function toggle(id){const a=all();const e=a.find(x=>x.id===id);e.active=!e.active;DB.set('exams',a);view()}
function dup(id){const e=JSON.parse(JSON.stringify(all().find(x=>x.id===id)));e.id=uid();e.title+=' (salinan)';e.active=false;DB.set('exams',[...all(),e]);toast('Ujian diduplikat dalam keadaan nonaktif');view()}
function remove(id){if(!confirm('Hapus ujian ini beserta semua hasilnya?'))return;DB.set('exams',all().filter(x=>x.id!==id));DB.set('results',DB.get('results',[]).filter(r=>r.examId!==id));view()}
function edit(id){ED=id?JSON.parse(JSON.stringify(all().find(x=>x.id===id))):blank();form()}
function read(){
 const t=v=>v?new Date(v).getTime():0;
 Object.assign(ED,{title:$('#t').value,subject:$('#s').value,duration:+$('#d').value||30,kkm:+$('#k').value||0,token:$('#tk').value.trim(),open:t($('#op').value),close:t($('#cl').value),maxWarn:+$('#mw').value||0,shuffle:$('#sh').checked,review:$('#rv').checked});
 ED.questions=[...document.querySelectorAll('.qb')].map(b=>({q:b.querySelector('textarea').value,opts:[...b.querySelectorAll('.oi')].map(i=>i.value),ans:+(b.querySelector('input[type=radio]:checked')?.value??0),exp:b.querySelector('.ex').value,w:+b.querySelector('.bw').value>0?+b.querySelector('.bw').value:1}));
}
function addQ(){read();ED.questions.push(blankQ());form()}
function delQ(n){read();if(ED.questions.length<2)return toast('Minimal 1 soal');ED.questions.splice(n,1);form()}
function addParsed(t){
 read();const{qs,miss}=parseQs(t);
 if(!qs.length)return toast('Tidak ada soal yang terbaca. Periksa format penulisan soal.');
 ED.questions=ED.questions.filter(q=>q.q.trim()||q.opts.some(x=>x.trim())).concat(qs);form();
 toast(qs.length+' soal diimpor'+(miss?`, ${miss} soal belum punya kunci jawaban (cek bulatan jawaban benar)`:''));
}
function imp(){const t=$('#imp').value.trim();if(!t)return toast('Tempel teks soal terlebih dulu');addParsed(t)}
async function impDocx(inp){
 const f=inp.files[0];if(!f)return;let t;
 try{t=await docxText(f)}catch(e){inp.value='';return toast('File tidak bisa dibaca. Gunakan format .docx (bukan .doc)')}
 inp.value='';addParsed(t);
}
function form(){
 $('#main').dataset.still=1;
 $('#main').innerHTML=`<div class="card"><h2>${ED.id?'Edit ujian':'Buat ujian baru'}</h2><div class="g2">
 <label class="f">Judul ujian<input id="t" value="${esc(ED.title)}"></label><label class="f">Mata pelajaran<input id="s" value="${esc(ED.subject)}"></label>
 <label class="f">Durasi (menit)<input id="d" type="number" min="1" value="${ED.duration}"></label><label class="f">Nilai KKM<input id="k" type="number" min="0" max="100" value="${ED.kkm}"></label>
 <label class="f">Token akses (kosongkan jika tidak perlu)<input id="tk" value="${esc(ED.token)}"></label><label class="f">Batas pindah tab (0 = tanpa batas)<input id="mw" type="number" min="0" value="${ED.maxWarn}"></label>
 <label class="f">Dibuka pada<input id="op" type="datetime-local" value="${loc(ED.open)}"></label><label class="f">Ditutup pada<input id="cl" type="datetime-local" value="${loc(ED.close)}"></label>
 <label><input id="sh" type="checkbox" ${ED.shuffle?'checked':''}> Acak urutan soal</label><label><input id="rv" type="checkbox" ${ED.review!==false?'checked':''}> Tampilkan pembahasan ke siswa</label></div></div>
 <div class="card"><b>Impor soal dari Word atau teks</b><p class="mu">Tiap soal berisi pertanyaan, pilihan A sampai D, lalu "Jawaban: B". Baris "Bobot: 2" dan "Pembahasan: ..." bersifat opsional. Nomor di depan pertanyaan boleh ada.</p><div class="row" style="justify-content:flex-start;margin:0 0 10px"><label class="btn sm" style="cursor:pointer">Pilih file Word (.docx)<input type="file" accept=".docx" hidden onchange="impDocx(this)"></label><a class="btn ghost sm" href="contoh/template-soal.docx" download>Unduh template Word</a></div><textarea id="imp" placeholder="Apa ibu kota Indonesia?&#10;A. Bandung&#10;B. Jakarta&#10;C. Medan&#10;D. Surabaya&#10;Jawaban: B&#10;Pembahasan: Jakarta adalah ibu kota saat ini."></textarea><button class="btn ghost" onclick="imp()">Impor soal</button></div>`+
 ED.questions.map((q,n)=>`<div class="card qb"><div class="row" style="margin:0 0 8px"><b>Soal ${n+1}</b><label class="f" style="grid-auto-flow:column;align-items:center">Bobot<input class="bw" type="number" min="0.5" step="0.5" value="${q.w??1}" style="width:84px"></label><button class="btn ghost sm del" onclick="delQ(${n})">Hapus soal</button></div><textarea placeholder="Tulis pertanyaan">${esc(q.q)}</textarea>
 ${q.opts.map((o,i)=>`<div class="orow"><input type="radio" name="r${n}" value="${i}" ${q.ans===i?'checked':''} title="Jawaban benar"><input class="oi" placeholder="Pilihan ${'ABCD'[i]}" value="${esc(o)}"></div>`).join('')}<input class="ex" placeholder="Pembahasan (opsional)" value="${esc(q.exp||'')}"><p class="mu">Pilih bulatan di samping jawaban yang benar.</p></div>`).join('')+
 `<p class="mu">Total bobot: ${ED.questions.reduce((a,q)=>a+(q.w??1),0)}. Nilai akhir = poin yang diperoleh dibagi total bobot, dikali 100.</p><div class="row"><button class="btn ghost" onclick="addQ()">Tambah soal</button><span><button class="btn ghost" onclick="view()">Batal</button> <button class="btn" onclick="save()">Simpan ujian</button></span></div>`;
}
function save(){
 read();
 if(!ED.title.trim())return toast('Judul ujian wajib diisi');
 if(ED.open&&ED.close&&ED.close<=ED.open)return toast('Waktu tutup harus setelah waktu buka');
 if(ED.questions.some(q=>!q.q.trim()||q.opts.some(o=>!o.trim())))return toast('Lengkapi semua pertanyaan dan pilihan jawaban');
 const a=all();
 if(ED.id)a[a.findIndex(x=>x.id===ED.id)]=ED;else{ED.id=uid();ED.teacherId=U.id;a.push(ED)}
 DB.set('exams',a);tab='ujian';toast('Ujian disimpan');view();
}
function results(){
 const rs=rows();
 return `<div class="row" style="margin:0 0 14px"><select id="fl" style="max-width:300px" onchange="filter=this.value;view()"><option value="">Semua ujian</option>${mine().map(e=>`<option value="${e.id}" ${filter===e.id?'selected':''}>${esc(e.title)}</option>`).join('')}</select><button class="btn ghost" onclick="csv()">Unduh CSV</button></div>
 <div class="stats"><div><b>${rs.length}</b>Peserta</div><div><b>${avgOf(rs.map(r=>r.score))}</b>Rata-rata</div><div><b>${rs.length?Math.max(...rs.map(r=>r.score)):0}</b>Tertinggi</div><div><b>${rs.length?Math.min(...rs.map(r=>r.score)):0}</b>Terendah</div><div><b>${rs.filter(r=>r.pass).length}</b>Lulus</div></div>
 <div class="card scroll"><table><tr><th>Siswa</th><th>Ujian</th><th>Nilai</th><th>Poin</th><th>Status</th><th>Pindah tab</th><th>Waktu</th><th></th></tr>${rs.map(r=>`<tr><td>${esc(r.userName)}</td><td>${esc(r.examTitle)}</td><td><b>${r.score}</b></td><td>${r.points!==undefined?r.points+'/'+r.maxPoints:'-'}</td><td><span class="badge ${r.pass?'ok':'bad'}">${r.pass?'Lulus':'Belum lulus'}</span></td><td>${r.warn||0}</td><td>${fmt(r.date)}</td><td><button class="btn ghost sm" onclick="reset('${r.id}')">Izinkan ulang</button></td></tr>`).join('')||'<tr><td colspan="8" class="mu">Belum ada siswa yang mengumpulkan jawaban.</td></tr>'}</table></div>`+analysis(rs);
}
function analysis(rs){
 const e=mine().find(x=>x.id===filter);
 if(!e)return '<p class="mu">Pilih satu ujian untuk melihat analisis butir soal.</p>';
 if(!rs.length)return '';
 return `<div class="card"><h3>Analisis butir soal</h3><p class="mu">Persentase siswa yang menjawab benar. Soal di bawah 40% mungkin terlalu sulit atau kuncinya perlu diperiksa.</p>`+e.questions.map((q,i)=>{const p=Math.round(rs.filter(r=>r.ans&&r.ans[i]===q.ans).length/rs.length*100);return `<p style="margin:12px 0 4px">${i+1}. ${esc(q.q.slice(0,90))} <b>${p}% benar</b> <span class="mu">(bobot ${q.w??1})</span></p><div class="bar"><i style="width:${p}%"></i></div>`}).join('')+'</div>';
}
function reset(id){if(!confirm('Hapus nilai ini agar siswa bisa mengerjakan ulang?'))return;DB.set('results',DB.get('results',[]).filter(r=>r.id!==id));view()}
function students(){
 const rs=DB.get('results',[]);
 return `<div class="card"><h3>Tambah siswa</h3><div class="g2"><input id="sn" placeholder="Nama lengkap"><input id="su" placeholder="Username" autocomplete="off"><input id="sp" placeholder="Password (minimal 4 karakter)" autocomplete="off"><button class="btn" onclick="addStudent()">Tambah siswa</button></div></div>
 <div class="card"><h3>Impor banyak siswa</h3><p class="mu">Satu siswa per baris dengan format: nama, username, password.</p><textarea id="bulk" placeholder="Andi Pratama, andi, andi123&#10;Siti Aisyah, siti, siti123"></textarea><button class="btn ghost" onclick="bulkStudents()">Impor siswa</button></div>
 <div class="card scroll"><table><tr><th>Nama</th><th>Username</th><th>Ujian selesai</th><th>Rata-rata</th><th></th></tr>${users().map(u=>{const x=rs.filter(r=>r.userId===u.id);return `<tr><td>${esc(u.name)}</td><td>${esc(u.username)}</td><td>${x.length}</td><td>${avgOf(x.map(r=>r.score))}</td><td><button class="btn ghost sm" onclick="resetPw('${u.id}')">Reset password</button> <button class="btn ghost sm del" onclick="delUser('${u.id}')">Hapus</button></td></tr>`}).join('')||'<tr><td colspan="5" class="mu">Belum ada siswa. Tambahkan siswa pertama di atas.</td></tr>'}</table></div>`;
}
function mk(name,un,pw){
 un=un.trim().toLowerCase();name=name.trim();
 if(!name||un.length<3||pw.length<4)return 'Lengkapi data: username minimal 3 huruf, password minimal 4 karakter';
 const us=DB.get('users',[]);
 if(us.some(u=>u.username===un))return 'Username "'+un+'" sudah dipakai';
 us.push({id:uid(),name,username:un,password:pw,role:'siswa'});DB.set('users',us);return '';
}
function addStudent(){const e=mk($('#sn').value,$('#su').value,$('#sp').value);if(e)return toast(e);toast('Siswa ditambahkan');view()}
function bulkStudents(){
 const L=$('#bulk').value.split('\n').map(s=>s.trim()).filter(Boolean);
 if(!L.length)return toast('Tempel daftar siswa terlebih dulu');
 let ok=0;const bad=[];
 L.forEach(l=>{const p=l.split(',').map(s=>s.trim());const e=p.length>=3?mk(p[0],p[1],p.slice(2).join(',')):'format salah';if(e)bad.push(p[0]);else ok++});
 toast(ok+' siswa ditambahkan'+(bad.length?`, ${bad.length} gagal (${bad.slice(0,3).join('; ')})`:''));view();
}
function resetPw(id){const p=prompt('Password baru (minimal 4 karakter):');if(p===null)return;if(p.length<4)return toast('Password terlalu pendek');const us=DB.get('users',[]);us.find(u=>u.id===id).password=p;DB.set('users',us);toast('Password diubah')}
function delUser(id){if(!confirm('Hapus siswa beserta semua nilainya?'))return;DB.set('users',DB.get('users',[]).filter(u=>u.id!==id));DB.set('results',DB.get('results',[]).filter(r=>r.userId!==id));view()}
function csv(){
 const q=s=>'"'+String(s).replace(/"/g,'""')+'"';
 const t=['Siswa,Ujian,Nilai,Status,Benar,Total,Poin,Poin maks,Pindah tab,Waktu',...rows().map(r=>[q(r.userName),q(r.examTitle),r.score,r.pass?'Lulus':'Belum lulus',r.correct,r.total,r.points??'',r.maxPoints??'',r.warn||0,q(fmt(r.date))].join(','))].join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+t],{type:'text/csv'}));a.download='hasil-ujian.csv';a.click();
}
view();
