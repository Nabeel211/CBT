const DB={get(k,d){try{const v=JSON.parse(localStorage.getItem('cbt_'+k));return v??d}catch(e){return d}},set(k,v){localStorage.setItem('cbt_'+k,JSON.stringify(v))},del(k){localStorage.removeItem('cbt_'+k)}};
const uid=()=>Math.random().toString(36).slice(2,9);
const $=(s,e=document)=>e.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=d=>new Date(d).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'});
function toast(m){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';document.body.append(t)}t.textContent=m;t.className='show';clearTimeout(t._t);t._t=setTimeout(()=>t.className='',2600)}
function seed(){
 if(DB.get('users'))return;
 DB.set('users',[{id:'u1',name:'Bu Rini (Guru)',username:'guru',password:'guru123',role:'guru'},{id:'u2',name:'Siswa Demo',username:'siswa',password:'siswa123',role:'siswa'}]);
 DB.set('exams',[{id:'e1',teacherId:'u1',title:'Latihan Dasar Informatika',subject:'Informatika',duration:10,active:true,shuffle:true,questions:[
  {q:'Singkatan dari CPU adalah...',opts:['Central Processing Unit','Computer Personal Unit','Central Program Utility','Control Processing Unit'],ans:0},
  {q:'Bahasa yang digunakan untuk menata tampilan halaman web adalah...',opts:['HTML','CSS','SQL','PHP'],ans:1},
  {q:'Sistem bilangan yang hanya memakai angka 0 dan 1 disebut...',opts:['Desimal','Oktal','Biner','Heksadesimal'],ans:2}]}]);
 DB.set('results',[]);
}
const me=()=>DB.get('session',null);
const goHome=u=>location.href=u.role==='guru'?'teacher.html':'student.html';
function guard(role){seed();const u=me();if(!u||u.role!==role){location.href='index.html';return null}$('#uname').textContent=u.name;return u}
function logout(){DB.del('session');location.href='index.html'}
function profileHTML(){const u=DB.get('users',[]).find(x=>x.id===me().id);return `<div class="card" style="max-width:420px"><h3>Profil</h3><p class="mu">Username: ${esc(u.username)}</p><div style="display:grid;gap:8px"><input id="pn" value="${esc(u.name)}" placeholder="Nama lengkap"><input id="pp" type="password" placeholder="Password baru (kosongkan jika tidak diganti)"><button class="btn" onclick="saveProfile()">Simpan profil</button></div></div>`}
function saveProfile(){const us=DB.get('users',[]),u=us.find(x=>x.id===me().id),n=$('#pn').value.trim(),p=$('#pp').value;if(!n)return toast('Nama wajib diisi');if(p&&p.length<4)return toast('Password minimal 4 karakter');u.name=n;if(p)u.password=p;DB.set('users',us);DB.set('session',{id:u.id,name:n,role:u.role});$('#uname').textContent=n;$('#pp').value='';toast('Profil disimpan')}
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function countUp(el){
 const m=el.textContent.match(/^(\d+)(\D*)$/);if(!m||el.dataset.d)return;el.dataset.d=1;if(calm)return;
 const to=+m[1],s=m[2],t0=performance.now();
 (function f(t){const p=Math.min(1,(t-t0)/900);el.textContent=Math.round(to*(1-Math.pow(1-p,3)))+s;if(p<1)requestAnimationFrame(f)})(t0);
}
new MutationObserver(()=>document.querySelectorAll('.stats b,.score').forEach(countUp)).observe(document.body,{childList:true,subtree:true});
function confetti(){
 if(calm)return;
 const c=document.createElement('canvas');c.className='confetti';document.body.append(c);
 const x=c.getContext('2d'),W=c.width=innerWidth,H=c.height=innerHeight,cols=['#0d9488','#2563eb','#fbbf24','#f472b6','#22c55e'];
 const P=Array.from({length:130},()=>({x:W/2,y:H*.35,vx:(Math.random()-.5)*15,vy:-Math.random()*13-4,s:Math.random()*8+4,r:Math.random()*6,c:cols[Math.random()*5|0]}));
 let n=0;(function f(){x.clearRect(0,0,W,H);P.forEach(p=>{p.vy+=.35;p.x+=p.vx;p.y+=p.vy;p.r+=.2;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.s/2,-p.s/2,p.s,p.s*.6);x.restore()});if(++n<160)requestAnimationFrame(f);else c.remove()})();
}
(function(){
 const R=document.documentElement,t=DB.get('theme');if(t)R.dataset.theme=t;
 const b=document.createElement('button');b.type='button';b.className='btn ghost sm tg';b.setAttribute('aria-label','Ganti tema');
 const dark=()=>R.dataset.theme==='dark'||(!R.dataset.theme&&matchMedia('(prefers-color-scheme:dark)').matches);
 const set=()=>b.textContent=dark()?'Mode terang':'Mode gelap';
 b.onclick=()=>{const n=dark()?'light':'dark';R.dataset.theme=n;DB.set('theme',n);set()};set();
 const h=$('.top>span');if(h)h.prepend(b);else{b.classList.add('float');document.body.append(b)}
})();
