seed();
if(me())goHome(me());
$('#f').onsubmit=e=>{
 e.preventDefault();
 const un=$('#un').value.trim().toLowerCase(),pw=$('#pw').value;
 const x=DB.get('users',[]).find(v=>v.username===un&&v.password===pw);
 if(!x)return toast('Username atau password salah');
 DB.set('session',{id:x.id,name:x.name,role:x.role});goHome(x);
};
