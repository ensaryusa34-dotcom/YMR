'use strict';
const $=s=>document.querySelector(s);
const app=$('#app'),dlg=$('#dlg'),file=$('#file');
const DEF={names:['EYA','YMR'],photos:['',''],met:'2026-04-04',since:'',phone:'05518373390',clothes:[],saved:[],period:[],moods:[],todos:[],draft:'',score:0};
let S=structuredClone(DEF),db,tab='home',filter='hepsi',month=null,outfit=null,weather='ılık',occ='günlük';

/* kayıt: fotoğraflar büyük olduğu için IndexedDB */
const openDB=()=>new Promise((res,rej)=>{const r=indexedDB.open('ymr',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const load=()=>new Promise(res=>{const r=db.transaction('kv').objectStore('kv').get('state');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)});
function save(){if(!db)return;const t=db.transaction('kv','readwrite');t.objectStore('kv').put(S,'state');t.onerror=t.onabort=()=>alert('Kaydedilemedi. Telefonda yer açıp tekrar dene.')}

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>iso(new Date());
const num=s=>{const[y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)/864e5};
const addDays=(s,n)=>new Date((num(s)+n)*864e5).toISOString().slice(0,10);
const nice=(s,y=true)=>new Date(s+'T12:00').toLocaleDateString('tr-TR',{day:'numeric',month:'long',...(y?{year:'numeric'}:{})});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

function pickImage(max,done){
  file.value='';
  file.onchange=()=>{const f=file.files[0];if(!f)return;
    const url=URL.createObjectURL(f),img=new Image();
    img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');
      c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
      const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(url);done(c.toDataURL('image/jpeg',.82),guessColor(c))};
    img.onerror=()=>alert('Fotoğraf açılamadı.');img.src=url};
  file.click();
}

/* ---------- ana sayfa ---------- */
function nextAnniv(start){
  const [y,m,d]=start.split('-').map(Number);const t=today();let yr=+t.slice(0,4),a;
  do{a=iso(new Date(yr,m-1,d));yr++}while(a<t||a<=start);
  return {date:a,left:num(a)-num(t),n:+a.slice(0,4)-y};
}
function home(){
  const start=S.since||S.met;let h='<button class="gear" data-a="settings" aria-label="Ayarlar">⚙️</button><h1>YMR</h1>';
  h+='<div class="card profiles">'+[0,1].map(i=>`<div class="pf"><div class="ava" data-a="photo" data-i="${i}" ${S.photos[i]?`style="background-image:url(${S.photos[i]})"`:''}>${S.photos[i]?'':'📷'}</div><b>${esc(S.names[i])}</b></div>`).join('<div style="font-size:30px;color:var(--rose)">♥</div>')+'</div>';
  if(!start) return h+'<div class="card"><b>Hikâyemiz ne zaman başladı?</b><p class="mut">Tarihleri bir kez girmen yeterli.</p><button class="btn" data-a="settings">Tarihleri gir</button></div>';
  const days=num(today())-num(start),a=nextAnniv(start);
  h+=`<div class="card hero">Beraber olduğumuz<b>${days}</b>gün</div>`;
  h+=`<div class="card"><div class="mut">Yıl dönümümüze</div><h1 style="margin:0;color:var(--rose)">${a.left===0?'Bugün! 🎉':a.left+' gün kaldı'}</h1><div class="mut">${a.n}. yıl · ${nice(a.date)}</div></div>`;
  if(S.met) h+=`<div class="card"><div class="mut">Tanışma tarihimiz</div><h2 style="margin:0">${nice(S.met)}</h2></div>`;
  return h;
}
function settings(){
  show(`<h2 style="margin-top:0">Ayarlar</h2>
  <label>Mesajların gideceği kişinin adı (sevgilin)</label><input id="n0" value="${esc(S.names[0])}">
  <label>Uygulamayı kullananın adı</label><input id="n1" value="${esc(S.names[1])}">
  <label>Tanışma tarihi</label><input type="date" id="met" value="${S.met}">
  <label>Sevgili olduğumuz tarih (boşsa tanışma tarihi sayılır)</label><input type="date" id="since" value="${S.since}">
  <label>Mesajların gideceği WhatsApp numarası</label><input type="tel" id="phone" placeholder="05xx xxx xx xx" value="${esc(S.phone)}">
  <button class="btn" data-a="saveSettings">Kaydet</button>
  <button class="btn alt" data-a="backup">Yedek al</button>
  <button class="btn alt" data-a="restore">Yedekten geri yükle</button>
  <button class="btn alt" data-a="close">Kapat</button>`);
}
function show(html){dlg.innerHTML=html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function normPhone(p){let d=p.replace(/\D/g,'').replace(/^00/,'');if(d.length===11&&d[0]==='0')d='9'+d;if(d.length===10&&d[0]==='5')d='90'+d;return d}

/* ---------- gardırop ---------- */
const CATS={ust:'Üst',alt:'Alt',elbise:'Elbise',dis:'Dış giyim',ayakkabi:'Ayakkabı',aksesuar:'Aksesuar'};
const COLORS=['siyah','beyaz','gri','bej','kahve','lacivert','mavi','yeşil','sarı','turuncu','kırmızı','pembe','mor'];
const NEUTRAL=['siyah','beyaz','gri','bej','kahve','lacivert'];
const WHEEL=['kırmızı','turuncu','sarı','yeşil','mavi','mor','pembe'];
function guessColor(c){
  const t=document.createElement('canvas');t.width=t.height=24;const x=t.getContext('2d',{willReadFrequently:true});
  x.drawImage(c,c.width*.3,c.height*.3,c.width*.4,c.height*.4,0,0,24,24);
  const d=x.getImageData(0,0,24,24).data,count={};
  for(let i=0;i<d.length;i+=4){const n=colorName(d[i]/255,d[i+1]/255,d[i+2]/255);count[n]=(count[n]||0)+1}
  return Object.keys(count).sort((a,b)=>count[b]-count[a])[0];
}
function colorName(r,g,b){
  const M=Math.max(r,g,b),m=Math.min(r,g,b),l=(M+m)/2,d=M-m,s=d?d/(1-Math.abs(2*l-1)):0;
  let h=0;if(d){h=M===r?((g-b)/d)%6:M===g?(b-r)/d+2:(r-g)/d+4;h=(h*60+360)%360}
  if(l<.17)return'siyah';if(l>.85&&d<.15)return'beyaz';if(s<.15)return'gri';
  if(h>=20&&h<50){if(l>.65)return'bej';if(l<.42)return'kahve'}
  if(h>=200&&h<260&&l<.38)return'lacivert';
  if(h<12||h>=350)return l>.7?'pembe':'kırmızı';
  if(h<40)return'turuncu';if(h<68)return'sarı';if(h<170)return'yeşil';if(h<255)return'mavi';if(h<300)return'mor';return'pembe';
}
const opt=(list,sel)=>list.map(([v,t])=>`<option value="${v}" ${v===sel?'selected':''}>${t}</option>`).join('');
function itemForm(it,isNew){
  show(`<img src="${it.img}" alt="">
  <label>Tür</label><select id="cat">${opt(Object.entries(CATS),it.cat)}</select>
  <label>Renk (fotoğraftan tahmin edildi, yanlışsa düzelt)</label><select id="col">${opt(COLORS.map(c=>[c,c]),it.col)}</select>
  <label>Hangi hava?</label><select id="sea">${opt([['her','Her mevsim'],['sıcak','Sıcak hava'],['soğuk','Soğuk hava']],it.sea)}</select>
  <label>Tarz</label><select id="sty">${opt([['her','Her yere'],['günlük','Günlük'],['şık','Şık'],['spor','Spor']],it.sty)}</select>
  <button class="btn" data-a="saveItem" data-i="${it.id}">Kaydet</button>
  ${isNew?'':`<button class="btn alt" data-a="delItem" data-i="${it.id}">Sil</button>`}
  <button class="btn alt" data-a="close">Vazgeç</button>`);
}
let pending=null;
function pairScore(a,b){
  if(NEUTRAL.includes(a)||NEUTRAL.includes(b))return a===b&&a!=='siyah'&&a!=='beyaz'?1:2;
  if(a===b)return 1;
  const d=Math.abs(WHEEL.indexOf(a)-WHEEL.indexOf(b)),k=Math.min(d,WHEEL.length-d);
  return k===1?1:k===3?0:-2;
}
function makeOutfit(){
  const ok=S.clothes.filter(c=>(c.sea==='her'||weather==='ılık'||c.sea===weather)&&(c.sty==='her'||c.sty===occ));
  const by=k=>ok.filter(c=>c.cat===k),rnd=a=>a[Math.floor(Math.random()*a.length)];
  const bases=[];by('ust').forEach(u=>by('alt').forEach(a=>bases.push([u,a])));by('elbise').forEach(e=>bases.push([e]));
  if(!bases.length){outfit=null;alert('Bu hava ve tarz için kombin çıkmadı. En az bir üst ile bir alt ya da bir elbise ekle.');return}
  const all=[];
  for(let n=0;n<300;n++){
    const p=[...rnd(bases)];
    if(weather!=='sıcak'&&by('dis').length&&(weather==='soğuk'||Math.random()<.5))p.push(rnd(by('dis')));
    if(by('ayakkabi').length)p.push(rnd(by('ayakkabi')));
    if(by('aksesuar').length)p.push(rnd(by('aksesuar')));
    let s=0,c=0;for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){s+=pairScore(p[i].col,p[j].col);c++}
    all.push({ids:p.map(x=>x.id),score:c?s/c:1});
  }
  const uniq=[...new Map(all.map(o=>[o.ids.join(),o])).values()].sort((a,b)=>b.score-a.score);
  const best=uniq.slice(0,8).filter(o=>!outfit||o.ids.join()!==outfit.ids.join());
  outfit=best.length?rnd(best):uniq[0];
}
const thumbs=ids=>'<div class="grid">'+ids.map(id=>S.clothes.find(c=>c.id===id)).filter(Boolean).map(c=>`<div class="it" data-a="edit" data-i="${c.id}" style="background-image:url(${c.img})"><small>${CATS[c.cat]}</small></div>`).join('')+'</div>';
const chips=(list,cur,a)=>'<div class="chips">'+list.map(([v,t])=>`<button class="chip ${v===cur?'on':''}" data-a="${a}" data-i="${v}">${t}</button>`).join('')+'</div>';
function wardrobe(){
  let h='<h1>Gardırop</h1><div class="card"><b>Bugün ne giysem?</b><label>Hava</label>'+chips([['sıcak','☀️ Sıcak'],['ılık','🌤️ Ilık'],['soğuk','❄️ Soğuk']],weather,'weather')+'<label>Nereye?</label>'+chips([['günlük','Günlük'],['şık','Şık'],['spor','Spor']],occ,'occ')+'<button class="btn" data-a="make">✨ Kombin öner</button></div>';
  if(outfit)h+='<div class="card"><h2 style="margin-top:0">Sana önerim</h2>'+thumbs(outfit.ids)+'<button class="btn alt" data-a="keep">♥ Bu kombini kaydet</button></div>';
  h+='<button class="btn" data-a="addItem" style="margin-bottom:12px">+ Kıyafet fotoğrafı ekle</button>';
  h+=chips([['hepsi','Hepsi'],...Object.entries(CATS)],filter,'filter');
  const list=S.clothes.filter(c=>filter==='hepsi'||c.cat===filter);
  h+=list.length?thumbs(list.map(c=>c.id)):'<p class="mut">Burası henüz boş. Kıyafetlerini düz bir zeminde, ortalayarak çek.</p>';
  if(S.saved.length)h+='<h2>Kayıtlı kombinlerim</h2>'+S.saved.map((o,i)=>`<div class="card">${thumbs(o)}<button class="btn alt" data-a="delSaved" data-i="${i}">Kombini sil</button></div>`).join('');
  return h;
}

/* ---------- regl takvimi ---------- */
function cycles(){
  const days=[...S.period].sort(),runs=[];
  days.forEach(d=>{const r=runs[runs.length-1];if(r&&num(d)-num(r.end)<=2){r.end=d}else runs.push({start:d,end:d})});
  const gaps=runs.slice(1).map((r,i)=>num(r.start)-num(runs[i].start)).filter(g=>g>=18&&g<=45).slice(-6);
  const lens=runs.slice(-6).map(r=>num(r.end)-num(r.start)+1).filter(l=>l>=2&&l<=10);
  const avg=(a,d)=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):d;
  return {last:runs[runs.length-1],cycle:avg(gaps,28),len:avg(lens,5),known:gaps.length};
}
function periodView(){
  const now=new Date();if(!month)month=new Date(now.getFullYear(),now.getMonth(),1);
  const c=cycles(),t=today(),guess=new Set();let info='Takvimde regl olduğun günlere dokunarak işaretle.';
  if(c.last){
    const next=addDays(c.last.start,c.cycle),left=num(next)-num(t);
    for(let k=1;k<=12;k++)for(let i=0;i<c.len;i++){const d=addDays(c.last.start,c.cycle*k+i);if(d>t)guess.add(d)}
    info=`<div class="mut">Tahmini sonraki regl</div><h2 style="margin:2px 0;color:var(--rose)">${nice(next)}</h2><div>${left>0?left+' gün kaldı':left===0?'Bugün bekleniyor':(-left)+' gün gecikmiş görünüyor (kaydetmeyi unutmuş da olabilirsin)'}</div><div class="mut">Ortalama döngü ${c.cycle} gün, süre ${c.len} gün${c.known?'':' (varsayılan; kayıt arttıkça sana göre hesaplanır)'}</div>`;
  }
  const y=month.getFullYear(),m=month.getMonth(),first=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate();
  let cells=['Pt','Sa','Ça','Pe','Cu','Ct','Pz'].map(d=>`<div class="mut">${d}</div>`).join('')+'<div></div>'.repeat(first);
  for(let d=1;d<=n;d++){const s=iso(new Date(y,m,d));const cl=[S.period.includes(s)?'p':guess.has(s)?'g':'',s===t?'t':''].join(' ');cells+=`<button class="${cl}" data-a="day" data-i="${s}" ${s>t?'disabled':''}>${d}</button>`}
  return `<h1>Regl Takvimi</h1><div class="card">${info}</div><div class="card"><div class="row" style="margin-bottom:10px"><button class="nb" data-a="month" data-i="-1">‹</button><b style="text-align:center">${month.toLocaleDateString('tr-TR',{month:'long',year:'numeric'})}</b><button class="nb" data-a="month" data-i="1">›</button></div><div class="cal">${cells}</div></div><p class="mut">Dolu daire: işaretlediğin gün · Kesik çizgi: tahmin. Tahminler şaşabilir, korunma amacıyla kullanma.</p>`;
}

/* ---------- EYA ---------- */
function eya(){
  let h=`<h1>EYA</h1><div class="card"><b>Günün nasıldı?</b><div class="score" style="margin-top:10px">${[1,2,3,4,5,6,7,8,9,10].map(i=>`<button class="${S.score===i?'on':''}" data-a="score" data-i="${i}">${i}</button>`).join('')}</div>
  <label>${esc(S.names[0])} için mesajın</label><textarea id="msg" rows="5" placeholder="İçinden geçenleri yaz…">${esc(S.draft)}</textarea>
  <button class="btn" data-a="send">WhatsApp'tan gönder 💌</button></div>`;
  if(S.moods.length)h+='<h2>Günlerim</h2>'+S.moods.slice(-30).reverse().map(x=>`<div class="card"><div class="row"><b>${nice(x.date)}</b><b style="text-align:right;color:var(--rose)">${x.score?x.score+'/10':''}</b></div><div style="white-space:pre-wrap;word-break:break-word">${esc(x.text)}</div></div>`).join('');
  return h;
}
function send(){
  const text=S.draft.trim();
  if(!text&&!S.score)return alert('Önce bir mesaj yaz ya da gününe puan ver.');
  const p=normPhone(S.phone);
  if(p.length<10){alert('Önce ayarlardan WhatsApp numarasını gir.');return settings()}
  const msg=(S.score?`Bugünkü puanım: ${S.score}/10\n`:'')+text;
  S.moods.push({date:today(),score:S.score,text});S.draft='';S.score=0;save();render();
  location.href='https://wa.me/'+p+'?text='+encodeURIComponent(msg.trim());
}

/* ---------- yapılacaklar ---------- */
function todos(){
  const t=today(),open=S.todos.filter(x=>!x.done).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
  const row=x=>`<div class="todo ${x.done?'done':''}"><button data-a="toggle" data-i="${x.id}" aria-label="Tamamla">${x.done?'●':'○'}</button><div>${esc(x.text)}${x.date?`<br><span class="mut">${nice(x.date)}</span>`:''}</div><button data-a="delTodo" data-i="${x.id}" aria-label="Sil">×</button></div>`;
  const group=(title,list)=>list.length?`<h2>${title}</h2><div class="card">${list.map(row).join('')}</div>`:'';
  return `<h1>Yapılacaklar</h1><div class="card"><input id="tt" placeholder="Ne yapacağız?"><label>Tarih (istersen)</label><input type="date" id="td"><button class="btn" data-a="addTodo">Ekle</button></div>`
  +group('Geciken',open.filter(x=>x.date&&x.date<t))+group('Bugün',open.filter(x=>x.date===t))+group('İleride',open.filter(x=>x.date>t))+group('Bir gün',open.filter(x=>!x.date))+group('Tamamlananlar',S.todos.filter(x=>x.done));
}

/* ---------- genel ---------- */
const TABS={home:['🏠','Ana Sayfa',home],wardrobe:['👗','Gardırop',wardrobe],period:['🌸','Regl',periodView],eya:['💌','EYA',eya],todos:['📝','Yapılacak',todos]};
function render(){
  app.innerHTML=TABS[tab][2]();
  $('#nav').innerHTML=Object.entries(TABS).map(([k,v])=>`<button class="${k===tab?'on':''}" data-a="tab" data-i="${k}"><i>${v[0]}</i>${v[1]}</button>`).join('');
}
const ACT={
  tab:i=>{tab=i;render();scrollTo(0,0)},
  settings,close:()=>dlg.close(),
  photo:i=>pickImage(500,u=>{S.photos[i]=u;save();render()}),
  saveSettings:()=>{S.names=[$('#n0').value.trim()||'EYA',$('#n1').value.trim()||'YMR'];
    if($('#met').value>today()||$('#since').value>today())return alert('Bu tarihler gelecekte olamaz.');
    S.met=$('#met').value;S.since=$('#since').value;S.phone=$('#phone').value.trim();save();dlg.close();render()},
  backup:async()=>{const f=new File([JSON.stringify(S)],'ymr-yedek-'+today()+'.json',{type:'application/json'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]})}catch(e){}return}
    const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click()},
  restore:()=>{const i=document.createElement('input');i.type='file';i.accept='.json,application/json';
    i.onchange=async()=>{try{const d=JSON.parse(await i.files[0].text());if(!Array.isArray(d.clothes)||!Array.isArray(d.todos))throw 0;
      if(!confirm('Şu anki bilgilerin yerine yedek yüklenecek. Emin misin?'))return;
      S={...structuredClone(DEF),...d};save();dlg.close();render()}catch(e){alert('Bu dosya bir YMR yedeği değil.')}};i.click()},
  addItem:()=>pickImage(800,(img,col)=>{pending={id:uid(),img,col,cat:filter==='hepsi'?'ust':filter,sea:'her',sty:'her'};itemForm(pending,true)}),
  edit:i=>{pending={...S.clothes.find(c=>c.id===i)};itemForm(pending,false)},
  saveItem:i=>{Object.assign(pending,{cat:$('#cat').value,col:$('#col').value,sea:$('#sea').value,sty:$('#sty').value});
    const k=S.clothes.findIndex(c=>c.id===i);k<0?S.clothes.unshift(pending):S.clothes[k]=pending;save();dlg.close();render()},
  delItem:i=>{if(!confirm('Bu kıyafet silinsin mi?'))return;S.clothes=S.clothes.filter(c=>c.id!==i);S.saved=S.saved.filter(o=>!o.includes(i));outfit=null;save();dlg.close();render()},
  filter:i=>{filter=i;render()},weather:i=>{weather=i;outfit=null;render()},occ:i=>{occ=i;outfit=null;render()},
  make:()=>{makeOutfit();render()},
  keep:()=>{if(!S.saved.some(o=>o.join()===outfit.ids.join())){S.saved.unshift(outfit.ids);save();render()}},
  delSaved:i=>{S.saved.splice(+i,1);save();render()},
  month:i=>{month=new Date(month.getFullYear(),month.getMonth()+ +i,1);render()},
  day:i=>{const k=S.period.indexOf(i);k<0?S.period.push(i):S.period.splice(k,1);save();render()},
  score:i=>{S.score=+i;save();render()},send,
  addTodo:()=>{const text=$('#tt').value.trim();if(!text)return;S.todos.push({id:uid(),text,date:$('#td').value,done:false});save();render()},
  toggle:i=>{const x=S.todos.find(t=>t.id===i);x.done=!x.done;save();render()},
  delTodo:i=>{if(!confirm('Silinsin mi?'))return;S.todos=S.todos.filter(t=>t.id!==i);save();render()}
};
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(el)ACT[el.dataset.a](el.dataset.i)});
document.addEventListener('input',e=>{if(e.target.id==='msg'){S.draft=e.target.value;save()}});

(async()=>{
  try{db=await openDB();S={...S,...await load()};S.phone=S.phone||DEF.phone}catch(e){alert('Bu tarayıcı kayıt yapamıyor. Gizli sekme kullanma.')}
  render();setTimeout(()=>$('#splash').classList.add('off'),2600);setTimeout(()=>$('#splash').remove(),3300);
  navigator.storage?.persist?.();
  if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&tab==='home')render()});
})();
