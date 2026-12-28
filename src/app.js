/* Class Inspection — © 2026 Nikos Koukounas. Με επιφύλαξη παντός δικαιώματος (ν.2121/1993). */
(function(){
'use strict';
var APP='Class Inspection',VER='__VER__',BUILD='__BUILD__';
var NA=window.CIA||null; // Android bridge
var WX=window.__CICFG||null; // έκδοση Windows (ClassInspection.exe): ρυθμίσεις cloud από τον εκκινητή
// ---------- βοηθητικά ----------
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function uid(p){return (p||'')+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function now(){return new Date().toISOString()}
function pad(n){return (n<10?'0':'')+n}
function fd(iso){if(!iso)return '';var d=new Date(iso);return pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()}
function fdt(iso){if(!iso)return '';var d=new Date(iso);return fd(iso)+' '+pad(d.getHours())+':'+pad(d.getMinutes())}
function dayKey(iso){return iso.slice(0,10)}
function lday(iso){var d=new Date(iso);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())} // τοπική ημέρα
function daysSince(iso){return iso?Math.floor((Date.now()-new Date(iso).getTime())/864e5):null}
function toLocalInput(iso){var d=iso?new Date(iso):new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())}
function fromLocalInput(v){return v?new Date(v).toISOString():now()}
function toast(m,ms){var t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toast._t);toast._t=setTimeout(function(){t.style.display='none'},ms||2600)}
function cmpStr(a,b){return String(a).localeCompare(String(b),'el',{numeric:true})}
function clone(o){return JSON.parse(JSON.stringify(o))}

// ---------- σταθερές ----------
var BLD={N:{n:'Νηπιαγωγείο',ic:'🧸'},D:{n:'Δημοτικό',ic:'🎒'},G:{n:'Γυμνάσιο',ic:'📘'},L:{n:'Λύκειο',ic:'🎓'},X:{n:'Άλλοι χώροι',ic:'🏢'}};
var BORD=['N','D','G','L','X'];
var TT={upd:{n:'Ενημέρωση',ic:'🔄'},inst:{n:'Εγκατάσταση προγράμματος',ic:'💿'},rep:{n:'Επισκευή',ic:'🛠️'},swap:{n:'Αντικατάσταση',ic:'🔁'},impr:{n:'Βελτίωση / Ρύθμιση',ic:'⚙️'},chk:{n:'Αυτόματος έλεγχος ενημερώσεων',ic:'🤖'},sys:{n:'Τύπος συστήματος',ic:'🧩'},pcq:{n:'Στοιχεία ΗΥ (QR)',ic:'📲'}};
var IST={open:{n:'Ανοιχτή',c:'bad'},prog:{n:'Σε εξέλιξη',c:'warn'},wait:{n:'Περιμένει ανταλλακτικό',c:'warn'},closed:{n:'Κλειστή',c:'ok'}};
var STI={ok:'✓',warn:'⚠',bad:'✗',na:'–'};
var STN={ok:'Εντάξει',warn:'Παρατήρηση',bad:'Πρόβλημα',na:'Δεν υπάρχει'};
function defChecklist(){return [
 {k:'upd',l:'Ενημερώσεις iiyama / Windows'},
 {k:'board',l:'Διαδραστικός: αφή και εικόνα'},
 {k:'pc',l:'Υπολογιστής: λειτουργία'},
 {k:'kb',l:'Πληκτρολόγιο (υπάρχει, μπαταρία, φθορά)'},
 {k:'mouse',l:'Ποντίκι (υπάρχει, μπαταρία, φθορά)'},
 {k:'cable',l:'Καλώδια και τροφοδοσία'},
 {k:'sound',l:'Ήχος'},
 {k:'net',l:'Σύνδεση internet (ταχύτητα)'},
 {k:'speed',l:'Ταχύτητα συστήματος'},
 {k:'proj',l:'Φωτεινότητα projector',only:'nuc_proj'}]}
var SEED=[['Δ003','D','Υπόγειο'],['Δ207','D','2ος'],['Δ212','D','2ος'],['Δ223','D','2ος'],
 ['Γ002','G','Ισόγειο'],['Γ003','G','Ισόγειο'],['Γ101','G','1ος'],['Γ102','G','1ος'],['Γ104','G','1ος'],['Γ105','G','1ος'],['Γ106','G','1ος'],['Γ108','G','1ος'],['Γ202','G','2ος'],['Γ206','G','2ος'],['Γ208','G','2ος'],['Γ209','G','2ος'],['Γ210','G','2ος'],
 ['Λ101','L','1ος'],['Λ104','L','1ος'],['Λ206','L','2ος'],['Λ207','L','2ος'],['Λ212','L','2ος'],['Λ213','L','2ος'],['Λ214','L','2ος'],['Λ215','L','2ος']];

// ---------- αποθήκευση (IndexedDB) ----------
var DB=null;
function idb(){return new Promise(function(res,rej){if(DB)return res(DB);var q=indexedDB.open('ClassInspection',1);q.onupgradeneeded=function(){var d=q.result;d.createObjectStore('kv');d.createObjectStore('photos')};q.onsuccess=function(){DB=q.result;res(DB)};q.onerror=function(){rej(q.error)}})}
function tx(store,mode,fn){return idb().then(function(d){return new Promise(function(res,rej){var t=d.transaction(store,mode),s=t.objectStore(store),r=fn(s);t.oncomplete=function(){res(r&&r.result)};t.onerror=function(){rej(t.error)}})})}
function kvGet(k){return tx('kv','readonly',function(s){return s.get(k)})}
function kvPut(k,v){return tx('kv','readwrite',function(s){return s.put(v,k)})}
function phGet(id){return tx('photos','readonly',function(s){return s.get(id)})}
function phPut(id,v){return tx('photos','readwrite',function(s){return s.put(v,id)})}
function phDel(id){return tx('photos','readwrite',function(s){return s.delete(id)})}
function phKeys(){return tx('photos','readonly',function(s){return s.getAllKeys()})}

var S=null; // κατάσταση
function blank(){return {app:'ClassInspection',schema:5,rooms:[],visits:[],tasks:[],issues:[],del:{},pcstatus:{},
 settings:{periodDays:30,checklist:defChecklist(),consumables:['Μπαταρία AA','Μπαταρία AAA','Πληκτρολόγιο','Ποντίκι','Καλώδιο HDMI','Καλώδιο USB'],programs:['Microsoft Office','Google Chrome','Mozilla Firefox','Adobe Reader','VLC','GeoGebra','Scratch','Veyon','iiyama Note / Whiteboard'],
 reportHead:'ΕΚΠΑΙΔΕΥΤΙΚΗ ΑΝΑΓΕΝΝΗΣΗ — Τμήμα Πληροφορικής',reportSign:'Nikos Koukounas, Τεχνικός IT',cloudUrl:'',cloudKey:'',lastSync:'',autoSync:true,invAuto:true,invSince:'',invCheck:'',invLast:'',qf:SFQ.slice(),qd:SDQ.slice(),qn:QNQ.slice(),mt:''}}}
function seedRooms(st){SEED.forEach(function(r){var x=newRoom(r[0],r[1],guessFloor(r[0])||r[2]);x.id='rs-'+ckey(r[0]);st.rooms.push(x)});ensureLabs(st)}
function newRoom(code,b,floor){return {id:uid('r'),code:code,name:'',b:b,floor:floor||'',pc:code,iiyama:'',kb:'',mouse:'',speakers:'',camera:'',other:'',notes:'',period:0,programs:[],active:true,mt:now()}}
var saveT=null,dirty=false;
function save(quiet){dirty=true;clearTimeout(saveT);saveT=setTimeout(function(){kvPut('state',S).then(function(){dirty=false;if(S.settings.cloudUrl&&S.settings.autoSync)scheduleSync()})},150)}
function touch(o){o.mt=now();return o}
function delRec(kind,id){var a=S[kind];for(var i=0;i<a.length;i++)if(a[i].id===id){a.splice(i,1);break}S.del[id]=now();save()}

// ---------- ευρετήρια ----------
function room(id){for(var i=0;i<S.rooms.length;i++)if(S.rooms[i].id===id)return S.rooms[i];return null}
function roomByCode(c){c=String(c||'').trim().toUpperCase();for(var i=0;i<S.rooms.length;i++){var r=S.rooms[i];if(r.code.toUpperCase()===c||(r.pc&&r.pc.toUpperCase()===c))return r}return null}
function rlabel(r){return r?(r.code+(r.name?' · '+r.name:'')):'—'}
function lastVisit(rid){var best=null;S.visits.forEach(function(v){if(v.roomId===rid&&!v.open&&v.kind!=='extra'&&(!best||v.date>best.date))best=v});return best}
function lastAnyVisit(rid){var best=null;S.visits.forEach(function(v){if(v.roomId===rid&&!v.open&&(!best||v.date>best.date))best=v});return best}
function periodOf(r){return r.period||S.settings.periodDays||30}
function openIssues(rid){return S.issues.filter(function(i){return i.status!=='closed'&&(!rid||i.roomId===rid)})}
function roomState(r){
  if(openIssues(r.id).length)return 'bad';
  var v=lastVisit(r.id);if(!v)return 'na';
  var d=daysSince(v.date);if(d>periodOf(r))return 'warn';
  var pcs=pcStatusFor(r);if(pcs&&pcs.updates&&pcs.updates.length)return 'warn';
  return 'ok'}
function overdue(){return S.rooms.filter(function(r){if(!r.active)return false;var v=lastVisit(r.id);return !v||daysSince(v.date)>periodOf(r)})}
function pcStatusFor(r){if(!r||!r.pc)return null;return S.pcstatus[String(r.pc).toUpperCase()]||null}
function roomsSorted(list){return (list||S.rooms).slice().sort(function(a,b){return BORD.indexOf(a.b)-BORD.indexOf(b.b)||cmpFloor(a.floor||'—',b.floor||'—')||cmpStr(a.code,b.code)})}
function floorsOf(b){var f={};S.rooms.forEach(function(r){if(r.b===b&&r.active)f[r.floor||'—']=1});return Object.keys(f).sort(cmpFloor)}

// ---------- πλοήγηση ----------
var STACK=[],V={},A={};
function go(view,args,replace){if(replace)STACK.pop();STACK.push({v:view,a:args||{}});render();window.scrollTo(0,0)}
function back(){if(closeOverlay())return true;if(STACK.length>1){STACK.pop();render();return true}return false}
function home(){STACK=[{v:'home',a:{}}];render()}
window.ciBack=function(){return back()};
function cur(){return STACK[STACK.length-1]}
function render(){
  var c=cur(),fn=V[c.v]||V.home,out=fn(c.a)||{};
  $('#ttl').textContent=out.title||APP;
  $('#bBack').classList.toggle('hid',STACK.length<=1);
  $('#bHome').classList.toggle('hid',STACK.length<=1);
  $('#main').innerHTML=out.html||'';
  var bb=$('#bbar');if(bb)bb.innerHTML=bottomBar();
  if(out.after)out.after();
  stickTop();
  hydratePhotos();
}

// ---------- ΑΡΧΙΚΗ / ΕΠΟΠΤΕΙΑ ----------
function kpi(ic,n,t,view,cls){return '<button class="tile kp '+cls+'" data-a="nav" data-x="'+view+'"><span class="ic">'+ico(ic)+'</span><span class="n">'+n+'</span><span class="t" style="font-size:15px">'+t+'</span></button>'}
function tile(ic,t,s,a,x,cls,n){return '<button class="tile '+(cls||'')+'" data-a="'+a+'" data-x="'+esc(x)+'"><span class="ic">'+ico(ic)+'</span>'+(n!=null?'<span class="n">'+n+'</span>':'')+'<span><span class="t">'+esc(t)+'</span><br><span class="s">'+esc(s)+'</span></span></button>'}

// v1.13: γραμμή μενού (λίστα) αντί για πολλά πλακίδια
function lrow(ic,t,sub,a,x,y,cls){return '<div class="it click lr'+(cls?' '+cls:'')+'" data-a="'+a+'" data-x="'+esc(x==null?'':x)+'"'+(y!=null&&y!==''?' data-y="'+esc(y)+'"':'')+'><span class="ic">'+ico(ic)+'</span><div class="bd"><div class="tt">'+esc(t)+'</div>'+(sub?'<div class="ss">'+esc(sub)+'</div>':'')+'</div><span class="chev">›</span></div>'}
V.labs=function(){var l=S.rooms.filter(function(r){return isLab(r)&&r.active});return {title:'Εργαστήρια',html:l.length?'<div class="grid">'+l.map(roomTile).join('')+'</div><p class="muted">Οι θέσεις ορίζονται στον «Εξοπλισμό» κάθε εργαστηρίου (1–30).</p>':'<div class="empty">Δεν υπάρχουν εργαστήρια.</div>'}};
V.overdue=function(){var l=roomsSorted(overdue());return {title:'Καθυστερημένες αίθουσες',html:l.length?'<p class="muted">Αίθουσες χωρίς τακτική επιθεώρηση μέσα στην περίοδο ('+S.settings.periodDays+' ημέρες, ή όση έχει οριστεί ανά αίθουσα).</p><div class="grid">'+l.map(roomTile).join('')+'</div>':'<div class="empty">Όλες οι αίθουσες έχουν επιθεωρηθεί εντός περιόδου. 👍</div>'}};
V.updates=function(){var l=roomsSorted(S.rooms.filter(function(r){var p=pcStatusFor(r);return r.active&&p&&p.updates&&p.updates.length}));
  return {title:'Διαθέσιμες ενημερώσεις',html:l.length?'<div class="list">'+l.map(function(r){var p=pcStatusFor(r);return '<div class="it click" data-a="room" data-x="'+r.id+'"><span class="ic">🔄</span><div class="bd"><div class="tt">'+esc(rlabel(r))+' · '+esc(r.pc)+'</div><div class="ss">'+p.updates.map(function(u){return esc(u.title||u)}).join('<br>')+'</div><div class="ss">Έλεγχος: '+fdt(p.date)+' ('+esc(p.src||'')+')</div></div></div>'}).join('')+'</div>':'<div class="empty">Δεν υπάρχουν αναφορές για σημαντικές ενημερώσεις.<br><span class="muted">Οι πληροφορίες έρχονται από MyTools / Inventory μέσω του cloud.</span></div>'}};

// ---------- ΑΙΘΟΥΣΕΣ ----------
V.buildings=function(){var h='<div class="grid big">';BORD.forEach(function(b){var rs=S.rooms.filter(function(r){return r.b===b&&r.active});if(!rs.length&&b==='X')return;var bad=rs.filter(function(r){return roomState(r)==='bad'}).length,w=rs.filter(function(r){return roomState(r)==='warn'||roomState(r)==='na'}).length;
  h+='<button class="tile b-'+b+'" data-a="nav" data-x="floors" data-y="'+b+'"><span class="ic">'+bldBadge(b)+'</span><span class="n">'+rs.length+'</span><span><span class="t">'+BLD[b].n+'</span><br><span class="s">'+(bad?ico('alert','sm')+' '+bad+' με φθορά · ':'')+(w?ico('clock','sm')+' '+w+' για έλεγχο':'')+(!bad&&!w?'Όλα εντάξει':'')+'</span></span></button>'});
  h+='</div><div class="btns"><button class="btn sec" data-a="nav" data-x="roomsAll">📋 Όλες οι αίθουσες</button><button class="btn sec" data-a="roomAdd">➕ Νέα αίθουσα</button><button class="btn sec" data-a="nav" data-x="qrPrint">🖨️ Εκτύπωση QR</button></div>';
  return {title:'Αίθουσες',html:h}};
V.floors=function(a){var b=a.y,fl=floorsOf(b);if(fl.length===1)return V.rooms({b:b,f:fl[0]});
  var h='<div class="grid big">'+fl.map(function(f){var n=S.rooms.filter(function(r){return r.b===b&&r.active&&(r.floor||'—')===f}).length;return '<button class="tile b-'+b+'" data-a="nav" data-x="rooms" data-y="'+b+'" data-z="'+esc(f)+'"><span class="ic">🏢</span><span class="n">'+n+'</span><span class="t">Όροφος: '+esc(f)+'</span></button>'}).join('')+'</div>';
  if(!fl.length)h='<div class="empty">Δεν υπάρχουν αίθουσες.<br><br><button class="btn" data-a="roomAdd" data-x="'+b+'">'+ico('plus')+' Νέα αίθουσα</button></div>';
  return {title:BLD[b].n,html:h}};
V.rooms=function(a){var b=a.b||a.y,f=a.f||a.z;var l=roomsSorted(S.rooms.filter(function(r){return r.b===b&&r.active&&(r.floor||'—')===f}));
  return {title:BLD[b].n+' · '+f,html:'<div class="grid">'+l.map(roomTile).join('')+'</div>'}};
V.roomsAll=function(a){var q=(a.q||'').toLowerCase(),f=a.f||'';var l=roomsSorted(S.rooms.filter(function(r){return !r.merged&&(!q||(r.code+' '+r.name+' '+r.pc).toLowerCase().indexOf(q)>=0)&&(f!=='lab'||isLab(r))&&(f!=='off'||!r.active)&&(f==='off'||r.active)}));
  var ch=[['','Όλες'],['lab','🧪 Εργαστήρια'],['off','Ανενεργές']].map(function(x){return '<button class="chip'+(f===x[0]?' on':'')+'" data-a="raF" data-x="'+x[0]+'">'+x[1]+'</button>'}).join('');
  return {title:'Αίθουσες',html:'<input class="in" id="q" placeholder="🔎 Αναζήτηση αίθουσας ή υπολογιστή (κωδικός, όνομα, ΗΥ)" value="'+esc(a.q||'')+'"><div class="chips" style="margin:10px 0">'+ch+'</div>'+
   '<div class="grid">'+l.map(roomTile).join('')+'</div>'+(l.length?'':'<div class="empty">Καμία αίθουσα.</div>')+
   (function(){if(!q||q.length<2)return '';var m=allPcs(),ks=Object.keys(m).filter(function(k){return k.toLowerCase().indexOf(q)>=0}).sort().slice(0,40);return ks.length?'<h2>Υπολογιστές ('+ks.length+')</h2><div class="list">'+ks.map(function(k){var x=m[k],r=x.rid&&room(x.rid);return lrow('🖥️',k,(r?rlabel(r):'χωρίς αίθουσα')+(x.seat?' · θέση '+x.seat:''),'pcGo',k)}).join('')+'</div>':''})()+
   '<h2>Ενέργειες</h2><div class="list">'+lrow('➕','Νέα αίθουσα','','roomAdd','')+lrow('📟','Firmware iiyama','Ποιες αίθουσες δεν έχουν την τελευταία έκδοση','nav','fw')+lrow('📺','Ασύρματη προβολή','Εφαρμογή και όνομα κάθε οθόνης, για τα QR σύνδεσης','nav','mir')+lrow('🖨️','Εκτύπωση QR πόρτας','Ετικέτες για τις αίθουσες','nav','qrPrint')+'</div>',
   after:function(){var i=$('#q');i.oninput=function(){a.q=i.value;var p=i.selectionStart;render();var j=$('#q');j.focus();j.setSelectionRange(p,p)}}}};
A.pcGo=function(e){go('pcCard',{pc:e.getAttribute('data-x')})};
A.raF=function(e){cur().a.f=e.getAttribute('data-x');render()};
function roomTile(r){var st=roomState(r),v=lastVisit(r.id),d=v?daysSince(v.date):null,oi=openIssues(r.id).length;
  return '<button class="tile st-'+st+'" data-a="room" data-x="'+r.id+'"'+(r.active?'':' style="opacity:.5"')+'><span class="ic"><span class="sd '+st+'"></span></span><span><span class="t">'+(isLab(r)?ico('flask','sm'):'')+esc(r.code)+'</span>'+(isLab(r)?' <span class="s">'+r.seats+' θέσεις</span>':'')+(r.name?'<br><span class="s">'+esc(r.name)+'</span>':'')+'<br><span class="s">'+(v?'Έλεγχος πριν '+d+' ημ.':'Χωρίς επιθεώρηση')+(oi?' · '+oi+' φθορ.':'')+'</span></span></button>'}

V.room=function(a){var r=room(a.id);if(!r)return {html:'<div class="empty">Η αίθουσα δεν βρέθηκε.</div>'};
  var v=lastVisit(r.id),oi=openIssues(r.id),p=pcStatusFor(r);
  var h='<div class="card b-'+r.b+'" style="border-left:8px solid var(--'+r.b+')"><div class="row"><div class="grow"><div style="font-size:24px;font-weight:700">'+esc(r.code)+(r.name?' <span class="muted">'+esc(r.name)+'</span>':'')+'</div><div class="muted">'+BLD[r.b].n+' · Όροφος '+esc(r.floor||'—')+(r.locLock?' 🔒':'')+' <button class="btn sm sec" data-a="locEdit" data-x="'+r.id+'">'+ico('edit')+' Θέση</button> · ΗΥ: '+esc(r.pc||'—')+(isLab(r)?' · 🧪 Εργαστήριο, '+r.seats+' θέσεις':'')+'</div><div class="muted">Σύστημα: '+esc(sysTxt(sysOf(r)))+(sysOf(r).t&&!sysOf(r).ok?' <span class="tag warn">προς επιβεβαίωση</span>':'')+(sysOf(r).t==='iiyama'?' · Firmware: '+esc(r.fw||'—'):'')+'</div>'+
   '<div class="muted">Τελευταία επιθεώρηση: '+(v?fdt(v.date)+' ('+daysSince(v.date)+' ημ.)':'—')+' · Περίοδος: '+periodOf(r)+' ημ.</div></div></div></div>';
  if(p&&p.updates&&p.updates.length)h+='<div class="card" style="border-left:8px solid var(--warn)"><b>🔄 Διαθέσιμες σημαντικές ενημερώσεις ('+esc(p.src||'')+', '+fdt(p.date)+')</b><div class="muted">'+p.updates.map(function(u){return esc(u.title||u)}).join('<br>')+'</div></div>';
  h+=vdCard(r)+labCard(r)+rdCard(r);
  h+='<div class="grid big acts">'+
   tile('✅','Επιθεώρηση','Τακτική ή έκτακτη επίσκεψη','visit',r.id+'|routine','st-ok')+
   tile('🧰','Εργασία','Ενημέρωση, εγκατάσταση, επισκευή…','taskRoom',r.id)+
   tile('🔴','Φθορά','Καταγραφή βλάβης','issueNew',r.id,'st-bad')+'</div>';
  if(oi.length)h+='<h2>Ανοιχτές φθορές ('+oi.length+')</h2>'+issueList(oi);
  var nf=roomFindings(r).length,np=r.inv&&r.inv.pcs.length,sy=sysOf(r),iy=sy.t==='iiyama';
  h+='<div class="rsec">'+
   '<div><h2>🖥️ Υπολογιστές</h2><div class="list">'+
    lrow('🖥️','Υπολογιστές αίθουσας',(np?np+' από Inventory':'Χωρίς στοιχεία Inventory')+(nf?' · ⚠ '+nf+' ευρήματα':''),'nav','pcs',r.id,nf?'warn':'')+
    lrow('📲','Λήψη από ΗΥ (QR)','Στοιχεία από MyTools / Inventory','pcqScan',r.id)+
    lrow('💿','Προγράμματα',(r.programs||[]).length+' εγκατεστημένα','nav','programs',r.id)+'</div></div>'+
   '<div><h2>🗓️ Ιστορικό</h2><div class="list">'+
    lrow('🗓️','Ιστορικό αίθουσας','Επιθεωρήσεις, εργασίες, φθορές','nav','roomLog',r.id)+
    lrow('🖼️','Φωτογραφίες','Άλμπουμ αίθουσας','nav','photos',r.id)+
    lrow('📄','Αναφορά αίθουσας','PDF με το ιστορικό','roomReport',r.id)+'</div></div>'+
   '<div><h2>✏️ Στοιχεία αίθουσας</h2><div class="list">'+
    lrow('🖥️','Εξοπλισμός και θέση','Μητρώο, κτίριο, όροφος, περίοδος','nav','roomEdit',r.id)+
    lrow('🧩','Τύπος συστήματος',sy.t?SYST[sy.t].n+(sy.ok?'':' · προς επιβεβαίωση'):'Δεν έχει οριστεί','nav','sysEdit',r.id,sy.t&&sy.ok?'':'warn')+
    (iy?lrow('📟','Firmware iiyama',r.fw?r.fw+(fwState(r)==='warn'?' · όχι τελευταία':''):'Δεν έχει καταγραφεί','fwSet',r.id,'',fwState(r)==='ok'?'':'warn'):'')+lrow('📺','Ασύρματη προβολή',mirTxt(r),'nav','mirEdit',r.id,iy&&mirMiss(r).length?'warn':'')+'</div></div>'+
   '</div>';
  var eq=[['Τύπος συστήματος',sysOf(r).t?sysTxt(sysOf(r)):''],['Firmware iiyama',sysOf(r).t==='iiyama'?r.fw:''],['Διαδραστικός',r.iiyama],['Πληκτρολόγιο',r.kb],['Ποντίκι',r.mouse],['Ηχεία',r.speakers],['Κάμερα',r.camera],['Άλλο',r.other],['Σημειώσεις',r.notes]].filter(function(x){return x[1]});
  if(eq.length)h+='<h2>Εξοπλισμός</h2><div class="card">'+eq.map(function(x){return '<div><span class="muted">'+x[0]+':</span> '+esc(x[1])+'</div>'}).join('')+'</div>';
  return {title:r.code,html:h}};

var FLOPT=['Υπόγειο','Ισόγειο','1ος','2ος',''];
function locNote(r){var l=codeLoc(r.code);if(r.locLock)return '<div class="lock">🔒 Η θέση ορίστηκε χειροκίνητα και δεν αλλάζει σε νέα εισαγωγή από το Inventory.'+(l?' <button class="btn sm sec" data-a="locAuto" data-x="'+r.id+'">Αυτόματα από τον κωδικό ('+BLD[l.b].n+' · '+l.floor+')</button>':'')+'</div>';
  return '<div class="muted" style="margin-top:6px">Αυτόματα από τον κωδικό: Λ/L Λύκειο, Δ/D Δημοτικό, Γ/G Γυμνάσιο, Ν Νηπιαγωγείο · 1ο ψηφίο: 0 Υπόγειο, 1 Ισόγειο, 2 1ος όροφος. Αν αλλάξεις κτίριο ή όροφο, η επιλογή σου κρατιέται.</div>'}
V.roomEdit=function(a){var r=a.y?room(a.y):null,isNew=!r;if(isNew){r=a.draft||(a.draft=newRoom('',a.b||'D',a.f||''))}
  var bo=BORD.map(function(b){return '<option value="'+b+'"'+(r.b===b?' selected':'')+'>'+BLD[b].n+'</option>'}).join('');
  function f(k,l,ph){return '<label class="f">'+l+'</label><input class="in" data-k="'+k+'" value="'+esc(r[k])+'" placeholder="'+esc(ph||'')+'">'}
  var h='<div class="card">'+f('code','Κωδικός αίθουσας *','π.χ. Γ101')+f('name','Όνομα / περιγραφή','π.χ. Εργαστήριο Πληροφορικής')+
   '<label class="f">Κτίριο</label><select class="in" data-k="b">'+bo+'</select><label class="f">Όροφος</label><select class="in" data-k="floor">'+FLOPT.concat(r.floor&&FLOPT.indexOf(r.floor)<0?[r.floor]:[]).map(function(x){return '<option value="'+esc(x)+'"'+((r.floor||'')===x?' selected':'')+'>'+flLbl(x)+(x==='2ος'?' (μόνο Γυμνάσιο)':'')+'</option>'}).join('')+'</select>'+locNote(r)+
   f('pc','Όνομα υπολογιστή','συνήθως ίδιο με την αίθουσα')+'<label class="f">Θέσεις ΗΥ (εργαστήριο: 1–30, 0 = απλή αίθουσα)</label><input class="in" type="number" min="0" max="30" data-k="seats" value="'+(r.seats||0)+'">'+'</div><div class="card">'+
   f('iiyama','Διαδραστικός (μοντέλο)','π.χ. iiyama PLT7514U 75″')+f('kb','Πληκτρολόγιο','ασύρματο (2×AAA) / ενσύρματο')+f('mouse','Ποντίκι','ασύρματο (1×AA) / ενσύρματο')+
   f('speakers','Ηχεία','')+f('camera','Κάμερα','')+f('other','Άλλος εξοπλισμός','')+
   '<label class="f">Σημειώσεις</label><textarea class="in" data-k="notes">'+esc(r.notes)+'</textarea>'+
   '<label class="f">Περίοδος επιθεώρησης (ημέρες, 0 = γενική ρύθμιση '+S.settings.periodDays+')</label><input class="in" type="number" min="0" data-k="period" value="'+(r.period||0)+'">'+
   '<label class="row" style="margin-top:12px"><input type="checkbox" data-k="active"'+(r.active?' checked':'')+' style="width:26px;height:26px"> Ενεργή αίθουσα</label></div>'+
   '<div class="btns"><button class="btn ok" data-a="roomSave" data-x="'+(isNew?'':r.id)+'">💾 Αποθήκευση</button>'+(isNew?'':'<button class="btn bad" data-a="roomDel" data-x="'+r.id+'">🗑️ Διαγραφή</button>')+'</div>';
  return {title:isNew?'Νέα αίθουσα':'Εξοπλισμός '+r.code,html:h}};
function readForm(o){$$('[data-k]').forEach(function(e){var k=e.getAttribute('data-k');o[k]=e.type==='checkbox'?e.checked:e.type==='number'?(+e.value||0):e.value.trim()});return o}

V.programs=function(a){var r=room(a.y);var ps=(r.programs||[]).slice().sort(function(x,y){return cmpStr(x.name,y.name)});
  var h='<div class="card"><div class="row"><input class="in grow" id="pn" list="pcat" placeholder="Όνομα προγράμματος"><input class="in" id="pv" placeholder="Έκδοση" style="width:140px"><button class="btn" data-a="progAdd" data-x="'+r.id+'">➕</button></div><datalist id="pcat">'+S.settings.programs.map(function(p){return '<option value="'+esc(p)+'">'}).join('')+'</datalist></div>';
  h+=ps.length?'<div class="list">'+ps.map(function(p,i){return '<div class="it"><span class="ic">💿</span><div class="bd"><div class="tt">'+esc(p.name)+(p.ver?' <span class="muted">'+esc(p.ver)+'</span>':'')+'</div><div class="ss">'+fd(p.date)+' · '+(p.src==='inventory'?'από Inventory':p.src==='mytools'?'από MyTools':p.src==='task'?'από εργασία':'χειροκίνητα')+'</div></div><button class="btn sm sec" data-a="progDel" data-x="'+r.id+'|'+esc(p.name)+'">✕</button></div>'}).join('')+'</div>':'<div class="empty">Δεν έχουν καταγραφεί προγράμματα.</div>';
  return {title:'Προγράμματα '+r.code,html:h}};
function addProgram(r,name,ver,src,date){if(!name)return;r.programs=r.programs||[];var ex=null;r.programs.forEach(function(p){if(p.name.toLowerCase()===name.toLowerCase())ex=p});
  if(ex){if(ver)ex.ver=ver;ex.date=date||now();ex.src=src}else r.programs.push({name:name,ver:ver||'',date:date||now(),src:src});touch(r)}

// ---------- ΙΣΤΟΡΙΚΟ ----------
function events(filter){var ev=[];
  S.visits.forEach(function(v){ev.push({k:v.kind==='extra'?'x':'v',date:v.date,roomId:v.roomId,o:v})});
  S.tasks.forEach(function(t){ev.push({k:'t',date:t.date,roomId:t.roomId,o:t})});
  S.issues.forEach(function(i){ev.push({k:'i',date:i.created,roomId:i.roomId,o:i})});
  if(filter)ev=ev.filter(filter);return ev.sort(function(a,b){return a.date<b.date?1:-1})}
function evHtml(e,showRoom){return '<div class="ev '+e.k+'"><div class="list">'+evItem(e,showRoom)+'</div></div>'}
function evItem(e,showRoom){var o=e.o,r=room(e.roomId),t,s='';
  if(e.k==='v'||e.k==='x'){var bad=o.items.filter(function(i){return i.s==='bad'}).length,w=o.items.filter(function(i){return i.s==='warn'}).length;
    t=(e.k==='x'?'⚡ Έκτακτη επίσκεψη':'✅ Επιθεώρηση')+(o.open?' <span class="tag warn">σε εξέλιξη</span>':'')+(vMulti(o)?' <span class="tag blue">'+esc(vPeriod(o))+'</span>':'');s=(o.reason?'Λόγος: '+esc(o.reason)+'<br>':'')+(bad?'<span class="tag bad">'+bad+' ✗</span> ':'')+(w?'<span class="tag warn">'+w+' ⚠</span> ':'')+(!bad&&!w&&o.items.length?'<span class="tag ok">όλα ✓</span> ':'')+esc(o.notes||'')+(o.items.some(function(i){return i.v})?'<br>'+o.items.filter(function(i){return i.v}).map(function(i){return esc(i.l)+itVal(i)}).join(' · '):'')+(o.seats?'<br>'+seatSummary(o):'')+visIssTxt(o)}
  else if(e.k==='t'){t=TT[o.type].ic+' '+TT[o.type].n+(o.title?': '+esc(o.title):'');s=esc(o.details||'').replace(/\n/g,'<br>')+(o.programs&&o.programs.length?'<br>Προγράμματα: '+esc(o.programs.join(', ')):'')+(o.batch?'<br><span class="tag blue">μαζική εργασία</span>':'')}
  else {t='🔴 Φθορά: '+esc(o.title);s='<span class="tag '+IST[o.status].c+'">'+IST[o.status].n+'</span> '+esc(o.equip||'')}
  var cons=(o.cons||[]).filter(function(c){return c.q}).map(function(c){return c.q+'× '+esc(c.n)}).join(', ');
  var act=e.k==='i'?'issue':e.k==='t'?'taskView':'visitView';
  return '<div class="it click" data-a="'+act+'" data-x="'+o.id+'"><div class="bd"><div class="ss">'+fdt(e.date)+(showRoom?' · <b>'+esc(rlabel(r))+'</b>':'')+'</div><div class="tt">'+t+'</div><div class="ss">'+s+(cons?'<br>🔋 '+cons:'')+((o.photos||[]).length?' · 📷 '+o.photos.length:'')+'</div></div></div>'}
// v1.12: ό,τι έγινε στην ίδια αίθουσα την ίδια μέρα = μία εγγραφή
function evGroups(ev){var g=[],m={};ev.forEach(function(e){var k=e.roomId+'|'+lday(e.date);if(!m[k]){m[k]={roomId:e.roomId,day:lday(e.date),date:e.date,ev:[]};g.push(m[k])}m[k].ev.push(e)});return g}
var EVN={v:['✅','επιθεώρηση','επιθεωρήσεις'],x:['⚡','έκτακτη επίσκεψη','έκτακτες επισκέψεις'],t:['🧰','εργασία','εργασίες'],i:['🔴','φθορά','φθορές']};
function evSum(evs){var c={};evs.forEach(function(e){c[e.k]=(c[e.k]||0)+1});return ['v','x','t','i'].filter(function(k){return c[k]}).map(function(k){return EVN[k][0]+' '+(c[k]>1?c[k]+' '+EVN[k][2]:EVN[k][1])}).join(' · ')}
function evGroupHtml(g,showRoom){if(g.ev.length===1)return evHtml(g.ev[0],showRoom);var r=room(g.roomId),k=g.ev.some(function(e){return e.k==='v'})?'v':g.ev.some(function(e){return e.k==='x'})?'x':g.ev[0].k;
  return '<div class="ev '+k+'"><div class="card evg" style="margin:0;padding:10px 12px"><div class="ss muted">'+fd(g.date)+(showRoom?' · <b>'+esc(rlabel(r))+'</b>':'')+'</div><div class="tt"><b>'+evSum(g.ev)+'</b></div><details><summary class="muted">Λεπτομέρειες ('+g.ev.length+')</summary><div class="list" style="margin-top:6px">'+g.ev.map(function(e){return evItem(e,false)}).join('')+'</div></details></div></div>'}
V.roomLog=function(a){var r=room(a.y),ev=events(function(e){return e.roomId===r.id});return {title:'Ιστορικό '+r.code,html:ev.length?'<div class="tl">'+evGroups(ev).map(function(g){return evGroupHtml(g,false)}).join('')+'</div>':'<div class="empty">Δεν υπάρχουν καταγραφές.</div>'}};
V.log=function(a){a.b=a.b||'';a.k=a.k||'';var lim=a.lim||60;
  var ev=events(function(e){var r=room(e.roomId);return (!a.b||(r&&r.b===a.b))&&(!a.k||e.k===a.k)});
  var h='<div class="chips">'+[['','Όλα'],['v','Επιθεωρήσεις'],['x','Έκτακτες'],['t','Εργασίες'],['i','Φθορές']].map(function(x){return '<button class="chip'+(a.k===x[0]?' on':'')+'" data-a="logF" data-x="k" data-y="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>'+
   '<div class="chips">'+[['','Όλα τα κτίρια']].concat(BORD.map(function(b){return [b,BLD[b].n]})).map(function(x){return '<button class="chip'+(a.b===x[0]?' on':'')+'" data-a="logF" data-x="b" data-y="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>';
  var gs=evGroups(ev);h+=gs.length?'<div class="tl">'+gs.slice(0,lim).map(function(g){return evGroupHtml(g,true)}).join('')+'</div>'+(gs.length>lim?'<button class="btn sec wide" data-a="logMore">Περισσότερα ('+(gs.length-lim)+')</button>':''):'<div class="empty">Δεν υπάρχουν καταγραφές.</div>';
  return {title:'Ημερολόγιο',html:'<div class="row" style="margin-bottom:8px"><button class="btn sm sec" data-a="nav" data-x="photos">🖼️ Φωτογραφίες</button></div>'+h}};

// ---------- ΕΠΙΘΕΩΡΗΣΗ ----------
function consEditor(cons){cons=cons||[];return '<label class="f">🔋 Μπαταρίες / ανταλλακτικά που χρησιμοποιήθηκαν</label><div class="card" style="padding:8px 12px">'+S.settings.consumables.map(function(n){var q=0;cons.forEach(function(c){if(c.n===n)q=c.q});return '<div class="row" style="padding:4px 0"><span class="grow">'+esc(n)+'</span><button class="btn sm sec" data-a="cq" data-x="-1">−</button><b class="cqv" data-cn="'+esc(n)+'" style="width:30px;text-align:center">'+q+'</b><button class="btn sm sec" data-a="cq" data-x="1">+</button></div>'}).join('')+'</div>'}
function readCons(){return $$('.cqv').map(function(e){return {n:e.getAttribute("data-cn"),q:+e.textContent}}).filter(function(c){return c.q>0})}
function photoBlock(ids,ctx){return '<label class="f">📷 Φωτογραφίες</label><div class="photos" id="phs">'+(ids||[]).map(function(id){return phThumb(id,true)}).join('')+'</div><div class="row"><button class="btn sec" data-a="photo" data-x="'+ctx+'">📷 Λήψη φωτογραφίας</button><button class="btn sec" data-a="photoFile" data-x="'+ctx+'">🖼️ Από αρχείο</button></div>'}
function phThumb(id,rm){return '<div class="ph" data-ph="'+id+'"><img data-pimg="'+id+'" alt="">'+(rm?'<button class="x" data-a="phRm" data-x="'+id+'">✕</button>':'')+'</div>'}
function readPhotos(){return $$('#phs .ph').map(function(e){return e.getAttribute('data-ph')})}

V.visit=function(a){var r=room(a.rid),extra=a.kind==='extra';var d=a.draft;
  if(!d&&!a.fresh){var pd=vdGet(r.id);if(pd){
    if(pd.open&&lday(pd.mt)!==lday(now())&&addDay(pd,pd.mt)){touch(pd);save(true)} // η προηγούμενη μέρα δεν είχε κλείσει με «Αποθήκευση ημέρας»
    d=a.draft=clone(pd);d.open=true;d.start=d.start||d.date;d.days=d.days||[];d.date=now();d.mkIssues=d.mkIssues!==false;d.sys=clone(sysOf(r));d.sysEdit=!sysOf(r).ok;d.openSeat=-1;
    setTimeout(function(){toast('📅 Συνέχεια της επίσκεψης από '+fd(d.start),3500)},50)}}
  if(!d){d=a.draft={id:uid('v'),roomId:r.id,kind:a.kind,date:now(),reason:'',items:ckFor(r).map(function(c){return {k:c.k,l:c.l,s:'',n:'',v:''}}),notes:'',photos:[],cons:[],mkIssues:true,sys:clone(sysOf(r)),sysEdit:!sysOf(r).ok,seats:isLab(r)?labSeatsDraft(r):null}}
  extra=d.kind==='extra';a.kind=d.kind;
  if(d.only!=null&&d.seats){var si=-1;d.seats.forEach(function(x,k){if(x.n===d.only)si=k});var sx=d.seats[si];
    return {title:'ΗΥ θέσης '+d.only+' · '+r.code,html:'<div class="card"><b>'+esc(rlabel(r))+'</b> · θέση '+d.only+(sx&&sx.pc?' · '+esc(sx.pc):'')+'<div class="muted">Επεξεργασία μόνο αυτού του υπολογιστή στην επιθεώρηση της '+(d.start?esc(vPeriod(d)):fdt(d.date))+'. Οι υπόλοιποι ΗΥ δεν αλλάζουν.</div><input type="hidden" id="vdate" value="'+toLocalInput(d.date)+'"></div>'+labEditor(d)+
     '<div class="btns"><button class="btn ok" data-a="visitSave">💾 Αποθήκευση αλλαγών</button><button class="btn sec" data-a="seatEditAll">Όλη η επιθεώρηση</button></div>'}}
  var h='<div class="card"><div class="row"><div class="grow"><b>'+esc(rlabel(r))+'</b><div class="muted">'+BLD[r.b].n+'</div></div><input class="in" type="datetime-local" id="vdate" value="'+toLocalInput(d.date)+'" style="width:auto"></div>'+
   '<div class="chips" style="margin-top:8px"><button class="chip'+(extra?'':' on')+'" data-a="vKind" data-x="routine">✅ Τακτική επιθεώρηση</button><button class="chip'+(extra?' on':'')+'" data-a="vKind" data-x="extra">⚡ Έκτακτη επίσκεψη</button></div>'+
   (extra?'<label class="f">Λόγος έκτακτης επίσκεψης *</label><input class="in" id="vreason" value="'+esc(d.reason)+'" placeholder="π.χ. αίτημα εκπαιδευτικού, δεν ανάβει ο πίνακας">':'')+'</div>'+
   (d.sysEdit?'<div class="card" style="border-left:8px solid var(--warn)"><b>Τύπος συστήματος</b><p class="muted">'+(sysOf(r).ok?'Αλλαγή τύπου: θα γραφτεί στο ιστορικό της αίθουσας.':'Πρώτη καταγραφή: επιβεβαίωσε ή διόρθωσε'+(d.sys.src?' (προσυμπλήρωση από Inventory)':'')+'.')+'</p>'+sysForm(d.sys)+'</div>':'<div class="card"><div class="row"><div class="grow"><b>Σύστημα:</b> '+esc(sysTxt(d.sys))+'</div><button class="btn sm sec" data-a="sysChg">✎ Αλλαγή</button></div></div>')+
   '<div class="card"><div class="row" style="justify-content:space-between"><b>Λίστα ελέγχου</b><button class="btn sm sec" data-a="allOk">✓ Όλα εντάξει</button></div>'+
   d.items.map(function(it,i){return '<div class="chk" data-i="'+i+'"><div class="lb">'+esc(it.l)+'</div><div class="seg">'+['ok','warn','bad','na'].map(function(s){return '<button class="'+s+(it.s===s?' on':'')+'" data-a="vs" data-x="'+i+'" data-y="'+s+'" title="'+STN[s]+'">'+STI[s]+'</button>'}).join('')+'</div>'+(CK_MEAS[it.k]?'<div class="row" style="gap:8px;margin-top:4px"><input class="in" data-m="'+i+'" inputmode="decimal" value="'+esc(it.v||'')+'" placeholder="'+CK_MEAS[it.k]+'" style="width:170px;min-height:40px"><span class="muted">'+esc(ckHint(r,it.k))+'</span></div>':'')+'<input class="in nt" data-n="'+i+'" value="'+esc(it.n)+'" placeholder="Παρατήρηση" style="min-height:40px;'+(it.s==='warn'||it.s==='bad'||it.n?'':'display:none')+'"></div>'}).join('')+
   '<div class="row" style="margin-top:10px"><input class="in grow" id="vextra" placeholder="Πρόσθετο σημείο ελέγχου (μόνο για αυτή την επίσκεψη)"><button class="btn sm" data-a="vAddItem">➕</button></div></div>'+
   (d.seats?labEditor(d):'')+'<div class="card"><label class="f">Γενικές παρατηρήσεις</label><textarea class="in" id="vnotes">'+esc(d.notes)+'</textarea><div class="chips" style="margin:4px 0">'+(S.settings.qn||[]).map(function(t){return '<button class="chip" data-a="vnChip" data-z="'+esc(t)+'">'+esc(t)+'</button>'}).join('')+'<button class="chip" style="border-style:dashed" data-a="qStar" data-x="-1" data-y="n">⭐ Κράτα ό,τι έγραψα</button></div>'+consEditor(d.cons)+photoBlock(d.photos,'visit')+
   '<label class="row" style="margin-top:12px"><input type="checkbox" id="vmk"'+(d.mkIssues?' checked':'')+' style="width:26px;height:26px"> Κάθε ✗ να ανοίγει εκκρεμότητα (φθορά)</label></div>'+
   (d.open&&(d.days||[]).length?'<div class="card"><b>📅 Ημέρες εργασίας ('+vDays(d)+')</b>'+d.days.map(function(x){return '<div style="margin-top:6px"><b>'+fd(x.d)+'</b><div class="muted">'+dayTxt(x).join('<br>')+'</div></div>'}).join('')+'</div>':'')+
   '<div class="btns"><button class="btn ok" data-a="visitSave">'+(d.open?'✅ Ολοκλήρωση επίσκεψης':'💾 Αποθήκευση')+'</button>'+(d.edit?'':'<button class="btn sec" data-a="visitDay">📅 Αποθήκευση ημέρας (συνεχίζω άλλη μέρα)</button>')+'</div>'+(d.open&&!d.edit?'<p class="muted" style="text-align:center">Ανοιχτή επίσκεψη από '+fd(d.start)+' · ό,τι αλλάζεις κρατιέται μόνο του και φαίνεται και στις άλλες συσκευές. Στο τέλος κάθε μέρας «Αποθήκευση ημέρας», στο τέλος της δουλειάς «Ολοκλήρωση».</p>':'');
  if(d.edit)h=h.replace('data-a="visitSave">💾 Αποθήκευση','data-a="visitSave">💾 Αποθήκευση αλλαγών');
  return {title:(d.edit?'Επεξεργασία: ':'')+(extra?'Έκτακτη επίσκεψη ':'Επιθεώρηση ')+r.code,html:h}};
function syncVisitDraft(){var c=cur();if(c.v!=='visit')return;try{return syncVisitDraft0()}finally{vdKeep(c.a.draft)}}
function syncVisitDraft0(){var c=cur();if(c.v!=='visit')return;var d=c.a.draft;if(d.only!=null){d.date=fromLocalInput($('#vdate').value);if(d.seats){$$('[data-sf]').forEach(function(e){d.seats[+e.getAttribute('data-sf')].found=e.value.trim()});$$('[data-sd]').forEach(function(e){d.seats[+e.getAttribute('data-sd')].done=e.value.trim()});$$('[data-sp]').forEach(function(e){d.seats[+e.getAttribute('data-sp')].pc=e.value.trim().toUpperCase()});$$('[id^="phs-s"]').forEach(function(b){var i=+b.id.slice(5);d.seats[i].photos=$$('.ph',b).map(function(e){return e.getAttribute('data-ph')})})}return}d.date=fromLocalInput($('#vdate').value);if($('#vreason'))d.reason=$('#vreason').value.trim();
  $$(".nt[data-n]").forEach(function(e){d.items[+e.getAttribute('data-n')].n=e.value.trim()});$$('[data-m]').forEach(function(e){d.items[+e.getAttribute('data-m')].v=e.value.trim()});if(d.sysEdit&&d.sys)sysRead(d.sys);if(d.seats){$$('[data-sf]').forEach(function(e){d.seats[+e.getAttribute('data-sf')].found=e.value.trim()});$$('[data-sd]').forEach(function(e){d.seats[+e.getAttribute('data-sd')].done=e.value.trim()});$$('[data-sp]').forEach(function(e){d.seats[+e.getAttribute('data-sp')].pc=e.value.trim().toUpperCase()});$$('[id^="phs-s"]').forEach(function(b){var i=+b.id.slice(5);d.seats[i].photos=$$('.ph',b).map(function(e){return e.getAttribute('data-ph')})})}d.notes=$('#vnotes').value.trim();d.cons=readCons();d.photos=readPhotos();d.mkIssues=$('#vmk').checked}
V.visitView=function(a){var v=null;S.visits.forEach(function(x){if(x.id===a.x)v=x});if(!v)return {html:'<div class="empty">—</div>'};var r=room(v.roomId);
  var h='<div class="card"><b>'+esc(rlabel(r))+'</b> · '+(v.start?esc(vPeriod(v)):fdt(v.date))+(v.open?' <span class="tag warn">σε εξέλιξη</span>':'')+'<div class="muted">'+(v.kind==='extra'?'Έκτακτη επίσκεψη · Λόγος: '+esc(v.reason):'Τακτική επιθεώρηση')+'</div></div>'+((v.days||[]).length?'<div class="card"><b>📅 Ημέρες εργασίας</b>'+v.days.map(function(x){return '<div style="margin-top:6px"><b>'+fd(x.d)+'</b><div class="muted">'+dayTxt(x).join('<br>')+'</div></div>'}).join('')+'</div>':'')+'<div class="card">'+
   v.items.map(function(i){return '<div class="chk"><div><div class="lb">'+esc(i.l)+itVal(i)+'</div>'+(i.n?'<div class="muted">'+esc(i.n)+'</div>':'')+'</div><span class="tag '+(i.s==='na'||!i.s?'':i.s)+'">'+(i.s?STI[i.s]+' '+STN[i.s]:'δεν ελέγχθηκε')+'</span></div>'}).join('')+'</div>'+
   (v.seats?'<div class="card"><b>Θέσεις ΗΥ</b>'+(v.open?'':' <span class="muted">· πάτα μια θέση για επεξεργασία μόνο αυτού του ΗΥ</span>')+'<div style="overflow-x:auto"><table class="seats"><thead><tr><th>Θέση</th>'+LCK.map(function(k){return '<th>'+k[1]+'</th>'}).join('')+'<th>Παρατηρήσεις</th></tr></thead><tbody>'+v.seats.map(function(x){return '<tr'+(v.open?'':' style="cursor:pointer" data-a="seatEdit" data-x="'+v.id+'|'+x.n+'" title="Επεξεργασία αυτού του ΗΥ"')+'><td><b>'+x.n+'</b>'+(v.open?'':' ✏️')+(x.pc?' <span class="muted">'+esc(x.pc)+'</span>':'')+'</td>'+LCK.map(function(k){var c=x.c[k[0]];return '<td><span class="sc '+(c||'')+'">'+(c?STI[c]:'·')+'</span></td>'}).join('')+'<td style="text-align:left">'+(x.found?'<b>Βρέθηκε:</b> '+esc(x.found)+'<br>':'')+(x.done?'<b>Έγινε:</b> '+esc(x.done):'')+(!x.found&&!x.done?esc(x.note||''):'')+((x.photos||[]).length?'<div class="photos">'+x.photos.map(function(id){return phThumb(id)}).join('')+'</div>':'')+'</td></tr>'}).join('')+'</tbody></table></div></div>':'')+
   (v.notes?'<div class="card"><b>Παρατηρήσεις</b><div>'+esc(v.notes)+'</div></div>':'')+consView(v.cons)+(v.photos.length?'<div class="photos">'+v.photos.map(function(id){return phThumb(id)}).join('')+'</div>':'')+
   (function(){var l=visIss(v);return l.length?'<div class="card"><b>Φθορές από αυτή την επίσκεψη</b>'+l.map(function(i){return '<div class="it click" data-a="issue" data-x="'+i.id+'" style="padding:6px 0;border:0"><div class="bd"><div>'+esc(i.title)+'</div><div class="ss">'+issRes(i)+(issFix(i)?': '+esc(issFix(i)):'')+'</div></div></div>'}).join('')+'<div class="muted" style="margin-top:6px">Η αναφορά δείχνει πάντα την τρέχουσα κατάσταση.</div></div>':''})()+
   '<div class="btns"><button class="btn ok" data-a="visitReport" data-x="'+v.id+'">📄 '+(v.seats?'Αναφορά ελέγχου εργαστηρίου':'Αναφορά επίσκεψης')+(v.open?' (προσωρινή)':'')+'</button>'+(v.open?'<button class="btn" data-a="vdResume" data-x="'+v.roomId+'">▶ Συνέχεια</button>':'<button class="btn" data-a="visitEdit" data-x="'+v.id+'">'+ico('edit')+' Επεξεργασία</button>')+'<button class="btn bad" data-a="recDel" data-x="visits|'+v.id+'">🗑️ Διαγραφή</button></div>';
  return {title:'Επιθεώρηση '+(r?r.code:''),html:h}};
function consView(c){c=(c||[]).filter(function(x){return x.q});return c.length?'<div class="card">🔋 '+c.map(function(x){return x.q+'× '+esc(x.n)}).join(', ')+'</div>':''}

// ---------- ΕΡΓΑΣΙΕΣ ----------
V.taskNew=function(a){var d=a.draft;if(!d)d=a.draft={type:a.type||'upd',rooms:a.rid?[a.rid]:[],date:now(),title:'',details:'',programs:[],cons:[],photos:[]};
  var h='<label class="f">Τύπος εργασίας</label><div class="grid">'+Object.keys(TT).filter(function(k){return k!=='chk'&&k!=='sys'&&k!=='pcq'}).map(function(k){return '<button class="tile'+(d.type===k?' st-ok':' st-na')+'" style="min-height:90px'+(d.type===k?';background:#e8f5ec':'')+'" data-a="tType" data-x="'+k+'"><span class="ic">'+TT[k].ic+'</span><span class="t" style="font-size:15px">'+TT[k].n+'</span></button>'}).join('')+'</div>';
  h+='<div class="card"><div class="row" style="justify-content:space-between"><b>Αίθουσες ('+d.rooms.length+')</b>'+(d.edit?'':'<button class="btn sm" data-a="tPick">🏫 Επιλογή</button>')+'</div><div class="chips">'+d.rooms.map(function(id){var r=room(id);return '<span class="chip on">'+esc(r?r.code:id)+'</span>'}).join('')+'</div>'+(d.rooms.length>1?'<div class="muted">Θα καταγραφεί μία εργασία σε κάθε αίθουσα (μαζική εργασία).</div>':'')+'</div>';
  h+='<div class="card"><label class="f">Ημερομηνία</label><input class="in" type="datetime-local" id="tdate" value="'+toLocalInput(d.date)+'">'+
   '<label class="f">Τίτλος</label><input class="in" id="ttitle" value="'+esc(d.title)+'" placeholder="'+(d.type==='upd'?'π.χ. Ενημέρωση iiyama firmware':'π.χ. ')+'">'+
   '<label class="f">Λεπτομέρειες</label><textarea class="in" id="tdet">'+esc(d.details)+'</textarea>';
  if(d.type==='inst'||d.type==='upd')h+='<label class="f">Προγράμματα ('+(d.type==='inst'?'θα προστεθούν':'θα ενημερωθούν')+' στη λίστα της αίθουσας)</label><div class="chips">'+S.settings.programs.concat(d.programs.filter(function(p){return S.settings.programs.indexOf(p)<0})).map(function(p){return '<button class="chip'+(d.programs.indexOf(p)>=0?' on':'')+'" data-a="tProg" data-x="'+esc(p)+'">'+esc(p)+'</button>'}).join('')+'</div><div class="row"><input class="in grow" id="tnp" placeholder="Άλλο πρόγραμμα"><button class="btn sm" data-a="tProgAdd">➕</button></div>';
  h+=consEditor(d.cons)+photoBlock(d.photos,'task')+'</div><div class="btns"><button class="btn ok" data-a="taskSave">💾 Αποθήκευση'+(d.edit?' αλλαγών':'')+'</button></div>';
  return {title:d.edit?'Επεξεργασία εργασίας':'Νέα εργασία',html:h}};
function syncTaskDraft(){var c=cur();if(c.v!=='taskNew')return;var d=c.a.draft;d.date=fromLocalInput($('#tdate').value);d.title=$('#ttitle').value.trim();d.details=$('#tdet').value.trim();d.cons=readCons();d.photos=readPhotos()}
V.taskView=function(a){var t=null;S.tasks.forEach(function(x){if(x.id===a.x)t=x});if(!t)return {html:'—'};var r=room(t.roomId);
  return {title:TT[t.type].n,html:'<div class="card"><div style="font-size:20px">'+TT[t.type].ic+' <b>'+esc(t.title||TT[t.type].n)+'</b></div><div class="muted">'+esc(rlabel(r))+' · '+fdt(t.date)+(t.batch?' · μαζική εργασία':'')+'</div>'+(t.details?'<p>'+esc(t.details).replace(/\n/g,'<br>')+'</p>':'')+(t.programs&&t.programs.length?'<div>Προγράμματα: '+esc(t.programs.join(', '))+'</div>':'')+(t.issueId?'<div class="muted">Συνδέεται με εκκρεμότητα</div>':'')+'</div>'+consView(t.cons)+((t.photos||[]).length?'<div class="photos">'+t.photos.map(function(id){return phThumb(id)}).join('')+'</div>':'')+
   '<div class="btns">'+(TT[t.type]&&t.type!=='chk'&&t.type!=='sys'&&t.type!=='pcq'?'<button class="btn" data-a="taskEdit" data-x="'+t.id+'">'+ico('edit')+' Επεξεργασία</button>':'')+'<button class="btn bad" data-a="recDel" data-x="tasks|'+t.id+'">🗑️ Διαγραφή</button></div>'}};
A.taskEdit=function(e){var t=null,id=e.getAttribute('data-x');S.tasks.forEach(function(x){if(x.id===id)t=x});if(!t)return;
  go('taskNew',{draft:{edit:t.id,type:t.type,rooms:[t.roomId],date:t.date,title:t.title||'',details:t.details||'',programs:(t.programs||[]).slice(),cons:clone(t.cons||[]),photos:(t.photos||[]).slice()}})};
V.pickRooms=function(a){var d=a.target,sel={};d.rooms.forEach(function(id){sel[id]=1});
  var h='<div class="btns"><button class="btn sec" data-a="pkNone">Καμία</button>'+BORD.map(function(b){return S.rooms.some(function(r){return r.b===b&&r.active})?'<button class="btn sec" data-a="pkB" data-x="'+b+'">Όλο το '+BLD[b].n+'</button>':''}).join('')+'</div>';
  BORD.forEach(function(b){var rs=roomsSorted(S.rooms.filter(function(r){return r.b===b&&r.active}));if(!rs.length)return;
    h+='<h2>'+BLD[b].n+'</h2>';floorsOf(b).forEach(function(f){var fr=rs.filter(function(r){return (r.floor||'—')===f});h+='<div class="row muted" style="margin:6px 0">Όροφος '+esc(f)+' <button class="btn sm sec" data-a="pkF" data-x="'+b+'" data-y="'+esc(f)+'">όλος ο όροφος</button></div><div class="chips">'+fr.map(function(r){return '<button class="chip'+(sel[r.id]?' on':'')+'" data-a="pk" data-x="'+r.id+'">'+esc(r.code)+'</button>'}).join('')+'</div>'})});
  h+='<div class="btns"><button class="btn ok" data-a="back">✓ Τέλος ('+d.rooms.length+')</button></div>';
  return {title:'Επιλογή αιθουσών',html:h}};

// ---------- ΕΚΚΡΕΜΟΤΗΤΕΣ ----------
function issueList(l){return '<div class="list">'+l.map(function(i){var r=room(i.roomId);return '<div class="it click" data-a="issue" data-x="'+i.id+'"><span class="ic">'+(i.status==='closed'?'🟢':i.status==='wait'?'📦':i.prio==='high'?'🚨':'🔴')+'</span><div class="bd"><div class="tt">'+esc(i.title)+'</div><div class="ss">'+esc(rlabel(r))+' · '+fd(i.created)+(i.equip?' · '+esc(i.equip):'')+(i.status==='wait'&&i.waitUntil?' · αναμένεται '+fd(i.waitUntil+'T12:00'):'')+'</div></div><span class="tag '+IST[i.status].c+'">'+IST[i.status].n+'</span></div>'}).join('')+'</div>'}
V.issues=function(a){a.st=a.st||'act';var l=S.issues.filter(function(i){return (!a.rid||i.roomId===a.rid)&&(a.st==='act'?i.status!=='closed':a.st===''||i.status===a.st)}).sort(function(x,y){return (y.prio==='high')-(x.prio==='high')||(x.created<y.created?1:-1)});
  var h='<div class="chips">'+[['act','Ανοιχτές & σε εξέλιξη'],['open','Ανοιχτές'],['prog','Σε εξέλιξη'],['wait','📦 Περιμένουν ανταλλακτικό'],['closed','Κλειστές'],['','Όλες']].map(function(x){return '<button class="chip'+(a.st===x[0]?' on':'')+'" data-a="isF" data-x="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>';
  var rc=recurring(a.rid?function(x){return x.roomId===a.rid}:null);if(rc.length)h+='<div class="card" style="border-left:8px solid var(--bad)"><b>🔁 Επαναλαμβανόμενες φθορές (12 μήνες)</b>'+rc.slice(0,5).map(function(g){return '<div>'+esc(rlabel(room(g.roomId)))+' · '+esc(g.label)+' · <b>'+g.n+'×</b></div>'}).join('')+'<div class="btns"><button class="btn sm sec" data-a="nav" data-x="recur">Όλες</button></div></div>';
  if(a.rid)h+='<div class="btns"><button class="btn bad" data-a="issueNew" data-x="'+a.rid+'">➕ Νέα φθορά στην '+esc(room(a.rid).code)+'</button></div>';
  return {title:a.rid?'Φθορές '+room(a.rid).code:'Εκκρεμότητες',html:h+(l.length?issueList(l):'<div class="empty">Καμία εκκρεμότητα.</div>')}};
V.issueNew=function(a){var d=a.draft;if(!d)d=a.draft={roomId:a.rid,title:'',equip:'',prio:'normal',details:'',photos:[]};var r=room(d.roomId);
  var eqs=['Διαδραστικός','Υπολογιστής','Πληκτρολόγιο','Ποντίκι','Καλώδια','Ηχεία','Δίκτυο','Άλλο'];
  return {title:(d.edit?'Επεξεργασία φθοράς ':'Νέα φθορά ')+r.code,html:'<div class="card"><label class="f">Εξοπλισμός</label><div class="chips">'+eqs.map(function(e){return '<button class="chip'+(d.equip===e?' on':'')+'" data-a="iEq" data-x="'+e+'">'+e+'</button>'}).join('')+'</div>'+
   '<label class="f">Τίτλος *</label><input class="in" id="ititle" value="'+esc(d.title)+'" placeholder="π.χ. Σπασμένο πλήκτρο Enter">'+
   '<label class="f">Περιγραφή</label><textarea class="in" id="idet">'+esc(d.details)+'</textarea>'+
   '<label class="f">Προτεραιότητα</label><div class="chips"><button class="chip'+(d.prio!=='high'?' on':'')+'" data-a="iPr" data-x="normal">Κανονική</button><button class="chip'+(d.prio==='high'?' on':'')+'" data-a="iPr" data-x="high">🚨 Επείγουσα</button></div>'+
   photoBlock(d.photos,'issue')+'</div><div class="btns"><button class="btn ok" data-a="issueSave">💾 Αποθήκευση'+(d.edit?' αλλαγών':'')+'</button></div>'}};
function syncIssueDraft(){var c=cur();if(c.v!=='issueNew')return;var d=c.a.draft;d.title=$('#ititle').value.trim();d.details=$('#idet').value.trim();d.photos=readPhotos()}
V.issue=function(a){var i=null;S.issues.forEach(function(x){if(x.id===a.x)i=x});if(!i)return {html:'—'};var r=room(i.roomId);
  var h='<div class="card"><div class="row"><div class="grow"><div style="font-size:20px"><b>'+esc(i.title)+'</b></div><div class="muted">'+esc(rlabel(r))+(i.equip?' · '+esc(i.equip):'')+' · '+fdt(i.created)+(i.prio==='high'?' · 🚨 Επείγουσα':'')+(i.status==='wait'&&i.waitUntil?' · 📦 αναμένεται '+fd(i.waitUntil+'T12:00'):'')+'</div></div><span class="tag '+IST[i.status].c+'">'+IST[i.status].n+'</span></div>'+(i.details?'<p>'+esc(i.details)+'</p>':'')+'</div>';
  h+='<h2>Ιστορικό ενεργειών</h2><div class="tl">'+i.hist.map(function(x){return '<div class="ev"><div class="card" style="margin:0"><div class="muted">'+fdt(x.d)+'</div><span class="tag '+IST[x.s].c+'">'+IST[x.s].n+'</span> '+esc(x.n||'')+'</div></div>'}).join('')+'</div>';
  if((i.photos||[]).length)h+='<div class="photos">'+i.photos.map(function(id){return phThumb(id)}).join('')+'</div>';
  h+='<div class="card"><label class="f">Ενέργεια / σημείωση</label><textarea class="in" id="inote" placeholder="π.χ. παραγγέλθηκε ανταλλακτικό"></textarea>'+photoBlock([],'issueUpd')+'<div class="btns">'+
   (i.status!=='prog'?'<button class="btn warn" data-a="iSt" data-x="'+i.id+'|prog">⏳ Σε εξέλιξη</button>':'')+
   (i.status!=='closed'?'<button class="btn sec" data-a="iWait" data-x="'+i.id+'">📦 Περιμένει ανταλλακτικό</button>':'')+
   (i.status!=='closed'?'<button class="btn ok" data-a="iSt" data-x="'+i.id+'|closed">✓ Επιλύθηκε</button>':'<button class="btn bad" data-a="iSt" data-x="'+i.id+'|open">↺ Επαναφορά</button>')+
   '<button class="btn sec" data-a="iSt" data-x="'+i.id+'|">📝 Μόνο σημείωση</button></div></div>'+
   '<div class="btns"><button class="btn sec" data-a="room" data-x="'+i.roomId+'">🏫 Αίθουσα</button>'+(i.fromVisit&&S.visits.some(function(v){return v.id===i.fromVisit})?'<button class="btn sec" data-a="visitReport" data-x="'+i.fromVisit+'">📄 Αναφορά επίσκεψης</button>':'')+'<button class="btn" data-a="issueEdit" data-x="'+i.id+'">'+ico('edit')+' Επεξεργασία</button><button class="btn bad" data-a="recDel" data-x="issues|'+i.id+'">🗑️ Διαγραφή</button></div>';
  return {title:'Εκκρεμότητα',html:h}};

// ---------- ΚΑΤΑΝΑΛΩΣΗ ----------
function consRows(from,to,b){var rows=[];function add(o,src){(o.cons||[]).forEach(function(c){if(!c.q)return;var r=room(o.roomId);if(b&&(!r||r.b!==b))return;var d=o.date||o.created;if(from&&d<from)return;if(to&&d>to)return;rows.push({d:d,r:r,n:c.n,q:c.q,src:src})})}
  S.visits.forEach(function(v){add(v,'Επιθεώρηση')});S.tasks.forEach(function(t){add(t,'Εργασία')});return rows.sort(function(a,b){return a.d<b.d?1:-1})}
V.consum=function(){var rows=consRows(),tot={},mon={};rows.forEach(function(x){tot[x.n]=(tot[x.n]||0)+x.q;var m=x.d.slice(0,7);mon[m]=mon[m]||{};mon[m][x.n]=(mon[m][x.n]||0)+x.q});
  var h='<div class="kpi">'+Object.keys(tot).map(function(n){return '<div class="tile"><span class="ic">🔋</span><span class="n">'+tot[n]+'</span><span class="t" style="font-size:15px">'+esc(n)+'</span></div>'}).join('')+'</div>';
  h+='<h2>Ανά μήνα</h2><div class="list">'+Object.keys(mon).sort().reverse().map(function(m){return '<div class="it"><span class="ic">📅</span><div class="bd"><div class="tt">'+m.slice(5)+'/'+m.slice(0,4)+'</div><div class="ss">'+Object.keys(mon[m]).map(function(n){return mon[m][n]+'× '+esc(n)}).join(' · ')+'</div></div></div>'}).join('')+'</div>';
  h+='<h2>Αναλυτικά</h2><div class="list">'+rows.slice(0,100).map(function(x){return '<div class="it"><div class="bd"><div class="tt">'+x.q+'× '+esc(x.n)+'</div><div class="ss">'+fdt(x.d)+' · '+esc(rlabel(x.r))+' · '+x.src+'</div></div></div>'}).join('')+'</div>';
  if(!rows.length)h='<div class="empty">Δεν έχει καταγραφεί κατανάλωση.</div>';
  return {title:'Μπαταρίες & ανταλλακτικά',html:h}};

// ---------- ΦΩΤΟΓΡΑΦΙΕΣ ----------
var phCache={};
function hydratePhotos(){$$('[data-pcap]').forEach(function(c){var id=c.getAttribute('data-pcap');if(c.textContent)return;phGet(id).then(function(p){if(!p)return;var rm=room(p.roomId);c.textContent=phStampTxt(p.code||(rm?rm.code:''),p.pc||(rm?roomPcName(rm):''),p.seat,p.date)})});$$('img[data-pimg]').forEach(function(im){var id=im.getAttribute('data-pimg');if(phCache[id]){im.src=phCache[id];return}phGet(id).then(function(p){if(p){phCache[id]=p.d;im.src=p.d}else if(S.settings.cloudUrl){cloudPhotoGet(id).then(function(d){if(d){phCache[id]=d;im.src=d}})}})});
  $$('.ph:not([data-a])').forEach(function(p){p.onclick=function(e){if(e.target.classList.contains('x'))return;var id=p.getAttribute('data-ph');if(phCache[id])showImg(phCache[id])}})}
function showImg(src){overlay('<img src="'+src+'" style="width:100%;border-radius:10px"><div class="btns"><button class="btn sec" data-a="ovClose">Κλείσιμο</button></div>')}
function stampAndStore(src,w,h,ctx,rr,dt,cover){
  var r=rr||camRoomLabel(),max=1600,sc=Math.min(1,max/Math.max(w,h)),W=Math.round(w*sc),H=Math.round(h*sc);
  var cv=document.createElement('canvas');cv.width=W;cv.height=H;var g=cv.getContext('2d');g.drawImage(src,0,0,W,H);
  var cs=camSeat&&cur().v==='visit'?camSeat:null,t=dt||now(),fs=Math.max(18,Math.round(W/38)),spc=cs?(cs.pc||''):roomPcName(r),txt=phStampTxt(r?r.code:'',spc,cs?cs.n:'',t);
  if(cover){g.fillStyle='#000';g.fillRect(0,H-Math.ceil(fs*2),W,Math.ceil(fs*2))}g.font='bold '+fs+'px sans-serif';var tw=g.measureText(txt).width;g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,H-fs*1.8,Math.min(W,tw+fs*1.4),fs*1.8);g.fillStyle='#ffd400';g.fillText(txt,fs*.7,H-fs*.55);
  var d=cv.toDataURL('image/jpeg',.72),id=uid('p');phCache[id]=d;
  return phPut(id,{id:id,d:d,roomId:r?r.id:'',code:r?r.code:'',date:t,ctx:cur().v,pc:spc,seat:cs?cs.n:'',up:false}).then(function(){var box=cs?$('#phs-s'+cs.i):$('#phs');if(box){box.insertAdjacentHTML('beforeend',phThumb(id,true));hydratePhotos()}toast('📷 Αποθηκεύτηκε'+(cs?' · '+(cs.pc||'Θέση '+cs.n):'')+(r?' · '+r.code:''));if(cs){var dd=cur().a.draft;if(dd&&dd.seats&&dd.seats[cs.i]){var sp=dd.seats[cs.i];sp.photos=sp.photos||[];if(sp.photos.indexOf(id)<0)sp.photos.push(id)}}save()})}
function phAll(){return tx('photos','readonly',function(s){return s.getAll()})}
function phName(p){var d=new Date(p.date||Date.now());return 'ClassInspection_'+(p.code||'χωρίς-αίθουσα')+'_'+d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'_'+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds())+'.jpg'}
V.photos=function(a){var r=a.y?room(a.y):null;return {title:r?'Φωτογραφίες '+r.code:'Φωτογραφίες',html:'<p class="muted">Οι φωτογραφίες μένουν μέσα στην εφαρμογή (όχι στη Συλλογή του tablet), με αίθουσα, ημερομηνία και ώρα.</p><div id="galbox"><div class="empty">Φόρτωση…</div></div>',
  after:function(){phAll().then(function(all){all=all.filter(function(p){return !r||p.roomId===r.id}).sort(function(x,y){return (x.date||'')<(y.date||'')?1:-1});
    if(!all.length){$('#galbox').innerHTML='<div class="empty">Δεν υπάρχουν φωτογραφίες.</div>';return}
    var groups={},order=[];all.forEach(function(p){var rm=room(p.roomId),k=(r?'':(rm?rm.code:(p.code||'Χωρίς αίθουσα'))+' · ')+fd(p.date);if(!groups[k]){groups[k]=[];order.push(k)}groups[k].push(p);phCache[p.id]=p.d});
    $('#galbox').innerHTML=order.map(function(k){return '<h2>'+esc(k)+' <span class="muted">('+groups[k].length+')</span></h2><div class="gal">'+groups[k].map(function(p){return '<div><div class="ph" data-a="phOpen" data-x="'+p.id+'"><img src="'+p.d+'"></div><div class="cap">'+fdt(p.date).slice(11)+(p.up?' · ☁':'')+'</div></div>'}).join('')+'</div>'}).join('')})}}};
A.phOpen=function(e){var id=e.getAttribute('data-x');phGet(id).then(function(p){if(!p)return;var rm=room(p.roomId);
  overlay('<img src="'+p.d+'" style="width:100%;border-radius:10px"><div class="muted" style="margin-top:6px">'+esc(rm?rlabel(rm):(p.code||'—'))+' · '+fdt(p.date)+'</div><div class="btns"><button class="btn sec" data-a="phExport" data-x="'+id+'">💾 Αντίγραφο στις Λήψεις</button><button class="btn bad" data-a="phDelG" data-x="'+id+'">🗑️ Διαγραφή</button><button class="btn sec" data-a="ovClose">Κλείσιμο</button></div>')})};
A.phExport=function(e){phGet(e.getAttribute('data-x')).then(function(p){var b64=p.d.split(',')[1];if(NA&&NA.saveFile){toast(NA.saveFile(phName(p),b64,'image/jpeg'),4000)}else{var a=document.createElement('a');a.href=p.d;a.download=phName(p);a.click()}})};
A.phDelG=function(e){var id=e.getAttribute('data-x');ask('Διαγραφή της φωτογραφίας από την εφαρμογή;',function(){phDel(id).then(function(){delete phCache[id];render()})},'Διαγραφή')};
function pickFile(accept,cb,capture){var i=document.createElement('input');i.type='file';i.accept=accept;if(capture)i.setAttribute('capture','environment');i.onchange=function(){if(i.files[0])cb(i.files[0])};i.click()}
function photoFromFile(f){var u=URL.createObjectURL(f),im=new Image(),dt=f.lastModified&&f.lastModified<Date.now()-60000?new Date(f.lastModified).toISOString():null;im.onload=function(){stampAndStore(im,im.naturalWidth,im.naturalHeight,'',camRoomLabel(),dt);URL.revokeObjectURL(u)};im.src=u}
var camStream=null,camFacing='environment',camN=0;
function camRoomLabel(){var c=cur(),rid=c.a.rid||(c.a.draft&&(c.a.draft.roomId||(c.a.draft.rooms||[])[0]))||c.a.id;var r=room(rid);if(!r&&c.v==='issue'){S.issues.forEach(function(x){if(x.id===c.a.x)r=room(x.roomId)})}return r}
function camOpen(mode,onFrame){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){if(mode==='photo')return pickFile('image/*',photoFromFile,true);toast('Η κάμερα δεν είναι διαθέσιμη σε αυτή τη συσκευή');return}
  camClose();camN=0;var r=camRoomLabel();
  var el=document.createElement('div');el.className='cam';el.id='cam';el.setAttribute('data-mode',mode);
  el.innerHTML='<video playsinline autoplay muted></video><canvas class="frz"></canvas><div class="msg">'+(mode==='qr'?'Στρέψε την κάμερα στο QR της αίθουσας':'📷 '+esc(r?rlabel(r):'Φωτογραφία'))+'</div><button class="x" data-a="camClose" title="Κλείσιμο">✕</button><span class="cnt"></span>'+
   '<div class="bar" id="camBar">'+(mode==='photo'?'<button class="cb" data-a="camClose">✓ Τέλος</button><button class="shot" data-a="camShot" title="Λήψη"></button><button class="cb" data-a="camFlip">🔄 Κάμερα</button>':'<button class="cb" data-a="camClose">✕ Κλείσιμο</button><button class="cb" data-a="camFlip">🔄 Κάμερα</button>')+'</div>';
  document.body.appendChild(el);camStart(onFrame)}
function camStart(onFrame){if(camStream){camStream.getTracks().forEach(function(t){t.stop()});camStream=null}
  navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:camFacing},width:{ideal:1920},height:{ideal:1080}},audio:false}).then(function(st){var c=$('#cam');if(!c){st.getTracks().forEach(function(t){t.stop()});return}camStream=st;var v=$('#cam video');v.srcObject=st;var pr=v.play();if(pr&&pr.catch)pr.catch(function(){});if(onFrame)onFrame(v);camStart._of=onFrame})
   .catch(function(e){var m=$('#cam')&&$('#cam').getAttribute('data-mode');camClose();if(m==='photo')pickFile('image/*',photoFromFile,true);else toast('Δεν δόθηκε πρόσβαση στην κάμερα: '+e.name,4000)})}
function camClose(){if(camStream){camStream.getTracks().forEach(function(t){t.stop()});camStream=null}var c=$('#cam');if(c)c.remove()}
function camReview(on){var c=$('#cam');if(!c)return;$('canvas.frz',c).style.display=on?'block':'none';$('video',c).style.display=on?'none':'block';
  $('#camBar').innerHTML=on?'<button class="cb" data-a="camRetake">↺ Ξανά</button><button class="cb ok" data-a="camKeep">✓ Κράτησέ τη</button>':'<button class="cb" data-a="camClose">✓ Τέλος</button><button class="shot" data-a="camShot" title="Λήψη"></button><button class="cb" data-a="camFlip">🔄 Κάμερα</button>'}
function qrScan(ctxRid,rawCb){pcqParts=null;var bd=null;
  // v1.8.1: ο αναγνώστης του Android είναι μόνο βοηθητικός (σε μερικά WebView δεν απαντά ποτέ)· κύριος ο jsQR σε κάθε καρέ
  try{if(window.BarcodeDetector&&BarcodeDetector.getSupportedFormats)BarcodeDetector.getSupportedFormats().then(function(f){if(f&&f.indexOf('qr_code')>=0)bd=new BarcodeDetector({formats:['qr_code']})}).catch(function(){})}catch(e){bd=null}
  camOpen('qr',function(v){var cv=document.createElement('canvas'),g=cv.getContext('2d',{willReadFrequently:true}),k=0;
  try{var tr=camStream&&camStream.getVideoTracks()[0],cp=tr&&tr.getCapabilities?tr.getCapabilities():{};if(cp.focusMode&&cp.focusMode.indexOf('continuous')>=0)tr.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(function(){})}catch(e){}
  if(ctxRid){var mm=$('#cam .msg');if(mm)mm.textContent='Στρέψε την κάμερα στα QR της οθόνης του ΗΥ (MyTools ή Inventory → «QR για Class Inspection»)'}
  if(rawCb){var mr=$('#cam .msg');if(mr)mr.textContent='Στρέψε την κάμερα στο QR που δείχνει η οθόνη'}
  function handle(txt){if(!txt)return false;
    if(rawCb){camClose();if(NA&&NA.vibrate)NA.vibrate(60);rawCb(txt);return true}
    if(/^CI1:/.test(txt)){var f=pcqFeed(txt),mg=$('#cam .msg');if(f&&mg)mg.textContent='ΗΥ: '+f.got+' από '+f.n+' QR'+(f.miss.length?' · λείπουν: '+f.miss.join(', '):'')+' — κράτα την κάμερα σταθερή';
      if(f&&f.done){var parts=pcqParts;camClose();if(NA&&NA.vibrate)NA.vibrate(60);pcqDecode(parts).then(function(d){go('pcQr',{d:d,rid:ctxRid||''})}).catch(function(e){toast('QR ΗΥ: '+e.message,5000)});return true}
      return false}
    var m=/^CI:R:(.+)$/.exec(txt),r=m?room(m[1]):roomByCode(txt);if(r){camClose();if(NA&&NA.vibrate)NA.vibrate(60);if(wk().m==='view')go('room',{id:r.id});else modeAction(r,'');return true}return false}
  function viaJs(){var W=v.videoWidth,H=v.videoHeight,sx=0,sy=0,sw=W,sh=H;
    if(k%2&&W>900){sw=W*0.6|0;sh=H*0.6|0;sx=(W-sw)/2|0;sy=(H-sh)/2|0}   // εναλλάξ: κέντρο σε πλήρη ανάλυση / όλο το καρέ
    var sc=Math.min(1,1280/sw);cv.width=sw*sc|0;cv.height=sh*sc|0;g.drawImage(v,sx,sy,sw,sh,0,0,cv.width,cv.height);
    var res=window.jsQR&&jsQR(g.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height,{inversionAttempts:'dontInvert'});return res&&res.data}
  function next(){setTimeout(loop,60)}
  function loop(){if(!camStream)return;if(!v.videoWidth){setTimeout(loop,150);return}k++;
    if(handle(viaJs()))return;
    if(bd&&k%3===0){var done=false,to=setTimeout(function(){if(!done){done=true;bd=null;next()}},900);
      bd.detect(v).then(function(l){if(done)return;done=true;clearTimeout(to);for(var i=0;i<(l||[]).length;i++)if(handle(l[i].rawValue))return;next()}).catch(function(){if(done)return;done=true;clearTimeout(to);bd=null;next()});return}
    next()}
  loop()})}

// ---------- QR ετικέτες ----------
function qrSvg(text,cell){var q=qrcode(0,'M');q.addData(text);q.make();return q.createSvgTag({cellSize:cell||4,margin:2,scalable:true})}
V.qrPrint=function(a){a.b=a.b||'';var l=roomsSorted(S.rooms.filter(function(r){return r.active&&(!a.b||r.b===a.b)}));
  var h='<div class="chips">'+[['','Όλα']].concat(BORD.map(function(b){return [b,BLD[b].n]})).map(function(x){return '<button class="chip'+(a.b===x[0]?' on':'')+'" data-a="qrF" data-x="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div><div class="btns"><button class="btn" data-a="qrDo">🖨️ Εκτύπωση / PDF ('+l.length+')</button></div><div class="pv" id="qrsheet"><div class="qrsheet">'+l.map(function(r){return '<div class="qrl"><div style="width:120px;margin:0 auto">'+qrSvg('CI:R:'+r.id)+'</div><b>'+esc(r.code)+'</b><small>'+esc(r.name||BLD[r.b].n)+'</small><small>Class Inspection</small></div>'}).join('')+'</div></div>';
  return {title:'QR αιθουσών',html:h}};

// ---------- ΑΝΑΦΟΡΕΣ ----------
var RT={summary:'Συγκεντρωτική αναφορά περιόδου',month:'Μηνιαία αναφορά',room:'Ιστορικό αίθουσας',bld:'Κατάσταση κτιρίου',period:'Εργασίες περιόδου',issues:'Ανοιχτές φθορές',overdue:'Αίθουσες χωρίς επιθεώρηση',cons:'Μπαταρίες & ανταλλακτικά',lab:'Αναφορά ελέγχου εργαστηρίου'};
V.reports=function(a){var d=a.d;if(!d){var t=new Date();d=a.d={type:'period',b:'',rid:'',from:new Date(t.getFullYear(),t.getMonth(),1).toISOString().slice(0,10),to:t.toISOString().slice(0,10),photos:false}}
  var h='<div class="btns" style="margin-top:0"><button class="btn" data-a="rMonth" data-x="cur">📅 Μηνιαία αναφορά: '+MONTHS[new Date().getMonth()]+'</button><button class="btn sec" data-a="rMonth" data-x="prev">📅 '+MONTHS[(new Date().getMonth()+11)%12]+'</button></div><div class="grid">'+Object.keys(RT).filter(function(k){return k!=='lab'}).map(function(k){return '<button class="tile'+(d.type===k?' st-ok':' st-na')+'" style="min-height:80px'+(d.type===k?';background:#e8f5ec':'')+'" data-a="rType" data-x="'+k+'"><span class="t" style="font-size:15px;margin:0">'+RT[k]+'</span></button>'}).join('')+'</div><div class="card">';
  if(d.type==='room')h+='<label class="f">Αίθουσα</label><select class="in" id="rrid">'+roomsSorted().map(function(r){return '<option value="'+r.id+'"'+(d.rid===r.id?' selected':'')+'>'+esc(rlabel(r))+' ('+BLD[r.b].n+')</option>'}).join('')+'</select>';
  else h+='<label class="f">Κτίριο</label><select class="in" id="rb"><option value="">Όλα τα κτίρια</option>'+BORD.map(function(b){return '<option value="'+b+'"'+(d.b===b?' selected':'')+'>'+BLD[b].n+'</option>'}).join('')+'</select>';
  if(d.type==='summary')h+='<div class="chips" style="margin:6px 0"><button class="chip" data-a="rQuick" data-x="3">Τελευταίοι 3 μήνες</button><button class="chip" data-a="rQuick" data-x="sy">Σχολικό έτος</button><button class="chip" data-a="rQuick" data-x="y">Ημερολογιακό έτος</button></div>';
  if(d.type==='month')h+='<label class="f">Μήνας</label><input class="in" type="month" id="rmon" value="'+(d.month||d.from.slice(0,7))+'">';
  else if(d.type!=='issues'&&d.type!=='overdue')h+='<div class="row"><div class="grow"><label class="f">Από</label><input class="in" type="date" id="rfrom" value="'+d.from+'"></div><div class="grow"><label class="f">Έως</label><input class="in" type="date" id="rto" value="'+d.to+'"></div></div>';
  if(d.type==='cons')h+='<div class="row" style="margin-top:8px"><button class="btn sm sec" data-a="nav" data-x="consum">🔋 Ιστορικό κατανάλωσης στην οθόνη</button></div>';
  h+='<label class="row" style="margin-top:12px"><input type="checkbox" id="rph"'+(d.photos?' checked':'')+' style="width:26px;height:26px"> Με φωτογραφίες</label></div><div class="btns"><button class="btn" data-a="rMake">👁️ Προεπισκόπηση</button></div>';
  return {title:'Αναφορές',html:h}};
function syncRepDraft(){var d=cur().a.d;if($('#rrid'))d.rid=$('#rrid').value;if($('#rb'))d.b=$('#rb').value;if($('#rfrom')){d.from=$('#rfrom').value;d.to=$('#rto').value}if($('#rmon')&&$('#rmon').value){d.month=$('#rmon').value;var mr=monthRange(d.month);d.from=mr.from;d.to=mr.to}d.photos=$('#rph').checked}
function inRange(iso,d){var k=dayKey(iso);return (!d.from||k>=d.from)&&(!d.to||k<=d.to)}
function phImgs(ids,d){return d.photos&&ids&&ids.length?'<div>'+ids.map(function(id){return '<span class="pfig"><img data-pimg="'+id+'"><span class="pcap" data-pcap="'+id+'"></span></span>'}).join('')+'</div>':''}
function tblRows(rows){return rows.map(function(r){return '<tr><td class="del noprint" data-a="rDelRow">✕</td>'+r.map(function(c){return '<td contenteditable="true">'+c+'</td>'}).join('')+'</tr>'}).join('')}
function tbl(head,rows){return rows.length?'<table><thead><tr><th class="noprint"></th>'+head.map(function(x){return '<th>'+x+'</th>'}).join('')+'</tr></thead><tbody>'+tblRows(rows)+'</tbody></table>':'<p contenteditable="true"><i>Δεν υπάρχουν εγγραφές.</i></p>'}
function evRow(e,d,withRoom){var o=e.o,t,det;if(e.k==='t'){t=TT[o.type].n;det=esc(o.title||'')+(o.details?'<br>'+esc(o.details).replace(/\n/g,'<br>'):'')+(o.programs&&o.programs.length?'<br>Προγράμματα: '+esc(o.programs.join(', ')):'')}
  else if(e.k==='i'){t='Φθορά ('+IST[o.status].n+')';det=esc(o.title)+(o.equip?' — '+esc(o.equip):'')+(o.details?'<br>'+esc(o.details):'')+(o.status!=='open'?'<br>'+issLine(o):'')}
  else{t=e.k==='x'?'Έκτακτη επίσκεψη':'Επιθεώρηση';var pr=o.items.filter(function(i){return i.s==='bad'||i.s==='warn'});var ms=o.items.filter(function(i){return i.v});det=(o.reason?'Λόγος: '+esc(o.reason)+'<br>':'')+(pr.length?pr.map(function(i){return STI[i.s]+' '+esc(i.l)+itVal(i)+(i.n?': '+esc(i.n):'')}).join('<br>'):'Όλα εντάξει')+(ms.length?'<br>'+ms.filter(function(i){return pr.indexOf(i)<0}).map(function(i){return esc(i.l)+itVal(i)}).join(' · '):'')+(o.seats?'<br>'+seatSummary(o):'')+(o.notes?'<br>'+esc(o.notes):'')+visIssTxt(o)}
  var c=(o.cons||[]).filter(function(x){return x.q}).map(function(x){return x.q+'× '+esc(x.n)}).join(', ');
  var row=[fdt(e.date)];if(withRoom)row.push(esc(rlabel(room(e.roomId))));row.push(t,det+(c?'<br>🔋 '+c:'')+phImgs(o.photos,d));return row}
var STR={ok:'✓',warn:'⚠',bad:'✗',na:'–'};
function evTypeTxt(e){return e.k==='t'?TT[e.o.type].n:e.k==='i'?'Φθορά ('+IST[e.o.status].n+')':(e.k==='x'?'Έκτακτη επίσκεψη':'Επιθεώρηση')+(e.o.open?' (σε εξέλιξη)':'')+(vMulti(e.o)?' '+vPeriod(e.o):'')}
// μία γραμμή ανά αίθουσα και ημέρα (χρονολογικά)
function grpRows(ev,d,withRoom){return evGroups(ev.slice().reverse()).map(function(g){var row=[fd(g.date)];if(withRoom)row.push(esc(rlabel(room(g.roomId))));
  row.push(g.ev.length>1?evSum(g.ev):evTypeTxt(g.ev[0]));row.push(g.ev.map(function(e){var r=evRow(e,d,false);return (g.ev.length>1?'<b>'+evTypeTxt(e)+':</b> ':'')+r[2]}).join('<br><br>'));return row})}
// ανά αίθουσα: σύνολα περιόδου
function roomTotals(ev,d,bl){var m={};function g(rid){return m[rid]||(m[rid]={rid:rid,v:0,t:0,i:0,c:0})}
  ev.forEach(function(e){var x=g(e.roomId);if(e.k==='v'||e.k==='x')x.v++;else if(e.k==='t'&&e.o.type!=='chk')x.t++;else if(e.k==='i')x.i++});
  S.issues.forEach(function(i){if(i.status!=='closed'||!bl(room(i.roomId)))return;var la=i.hist[i.hist.length-1];if(la&&inRange(la.d,d))g(i.roomId).c++});
  return roomsSorted(Object.keys(m).map(room).filter(function(r){return r})).map(function(r){var x=m[r.id];return [esc(rlabel(r)),x.v,x.t,x.i,x.c,openIssues(r.id).length]})}
// v1.13.1: οι αναφορές δείχνουν πάντα την τρέχουσα κατάσταση των φθορών (επίλυση, ανταλλακτικό) — βγαίνουν από τα δεδομένα τη στιγμή που ανοίγουν
function visIss(v){var a=lday(v.start||v.date),b=lday(v.date);return S.issues.filter(function(i){return i.fromVisit===v.id||(!i.fromVisit&&i.roomId===v.roomId&&(i.seat||i.chk)&&lday(i.created)>=a&&lday(i.created)<=b)})}
function issLine(i){var f=issFix(i);return issRes(i)+(f?': '+esc(f):'')}
function itIss(v,it){var l=visIss(v).filter(function(i){return !i.seat&&i.chk===it.k});return l.length?'<br>'+l.map(issLine).join('<br>'):''}
function visIssTxt(v){var l=visIss(v);if(!l.length)return '';var c=l.filter(function(i){return i.status==='closed'}).length;return '<br><b>Φθορές: '+c+'/'+l.length+' αποκαταστάθηκαν</b>'+l.map(function(i){return '<br>• '+esc(i.title)+' — '+issLine(i)}).join('')}
function issFix(i){var l=null;(i.hist||[]).forEach(function(h){if(h.s===i.status)l=h});var n=l&&l.n&&['Επιλύθηκε','Σε εξέλιξη','Επαναφορά'].indexOf(l.n)<0&&!/^Περιμένει ανταλλακτικό/.test(l.n)?l.n:'';return n}
function issRes(i,plain){var st=i.status,t=st==='closed'?'✅ Αποκαταστάθηκε'+(i.closed?' '+fd(i.closed):''):st==='wait'?'📦 Περιμένει ανταλλακτικό'+(i.waitUntil?' (έως '+fd(i.waitUntil+'T12:00')+')':''):st==='prog'?'🔧 Σε εξέλιξη':'✗ Εκκρεμεί';
  if(plain)return t;var c={closed:'#1e7a3c',wait:'#a86a00',prog:'#a86a00',open:'#b3261e'}[st]||'#333';return '<b style="color:'+c+'">'+esc(t)+'</b>'}
function seatDone(s,v){var a=esc(s.done||''),l=visIss(v).filter(function(i){return i.seat===s.n});l.forEach(function(i){a+=(a?'<br>':'')+issLine(i)});return a||'—'}
function issSection(v){var l=visIss(v);if(!l.length)return '';var c=l.filter(function(i){return i.status==='closed'}).length;
  return '<h2>Κατάσταση φθορών ('+c+' από '+l.length+' αποκαταστάθηκαν · στις '+fd(now())+')</h2>'+tbl(['Φθορά','Κατάσταση','Τι έγινε'],l.map(function(i){return [esc(i.title),issRes(i),esc(issFix(i))||'—']}))}
function labReport(v,r,d){var ss=v.seats||[],chk=ss.filter(function(s){return LCK.some(function(k){return s.c[k[0]]})}),bad=ss.filter(function(s){return LCK.some(function(k){return s.c[k[0]]==='bad'||s.c[k[0]]==='warn'})}),nt=ss.filter(seatHas),h='',md=(v.days||[]).length>0;
  if(!ss.length){var it=v.items.filter(function(i){return i.s||i.n||i.v});h+='<h2>Έλεγχοι</h2>'+tbl(['Έλεγχος','Κατάσταση','Τιμή / σημείωση'].concat(md?['Ημ/νία']:[]),it.map(function(i){return [esc(i.l),(i.s?STI[i.s]+' '+STN[i.s]:'')+itIss(v,i),esc((i.v||'')+(i.v&&i.n?' · ':'')+(i.n||''))].concat(md?[i.at?fd(i.at):'']:[])}));
    if(v.reason)h+='<p><b>Λόγος επίσκεψης:</b> '+esc(v.reason)+'</p>'}
  else h+='<h2>Σύνοψη</h2>'+tbl(['Θέσεις','Ελέγχθηκαν','Χωρίς πρόβλημα','Με πρόβλημα','Με παρατηρήσεις'],[[ss.length,chk.length,chk.length-bad.length,bad.length,nt.length]]);
  h+='<h2>Έλεγχοι ανά υπολογιστή</h2><p style="font-size:11px;color:#555">✓ εντάξει · ⚠ θέλει προσοχή · ✗ πρόβλημα · – δεν αφορά</p>'+tbl(['Θέση','ΗΥ'].concat(LCK.map(function(k){return k[1]})).concat(['Τι βρέθηκε','Τι έγινε']).concat(md?['Ημ/νία']:[]),ss.filter(function(s){return LCK.some(function(k){return s.c[k[0]]})||seatHas(s)}).map(function(s){
    return [s.n,esc(s.pc||'—')].concat(LCK.map(function(k){var c=s.c[k[0]];return c?'<b style="color:'+({ok:'#1e7a3c',warn:'#a86a00',bad:'#b3261e',na:'#666'}[c])+'">'+STR[c]+'</b>':''})).concat([esc(s.found||(!s.done?s.note||'':''))||'—',seatDone(s,v)]).concat(md?[s.at?fd(s.at):'']:[])}));

  if(md)h+='<h2>Ημερολόγιο εργασιών ανά ημέρα</h2>'+tbl(['Ημ/νία','Τι έγινε'],v.days.map(function(x){return [fd(x.d),dayTxt(x).join('<br>')||'—']}));
  var pr=ss.length?v.items.filter(function(i){return i.s==='bad'||i.s==='warn'||i.n}):[];if(pr.length)h+='<h2>Γενικοί έλεγχοι αίθουσας</h2>'+tbl(['Έλεγχος','Κατάσταση','Σημείωση'],pr.map(function(i){return [esc(i.l),(STI[i.s]||'')+itIss(v,i),esc(i.n||'')]}));
  h+=issSection(v);
  if(v.notes)h+='<h2>Γενικές παρατηρήσεις</h2><p contenteditable="true">'+esc(v.notes)+'</p>';

  var cs=(v.cons||[]).filter(function(x){return x.q});if(cs.length)h+='<h2>Αναλώσιμα / ανταλλακτικά</h2>'+tbl(['Είδος','Ποσότητα'],cs.map(function(x){return [esc(x.n),x.q]}));
  var oi=openIssues(r.id);h+='<h2>Ανοιχτές εκκρεμότητες εργαστηρίου</h2>'+tbl(['Ημ/νία','Φθορά','Κατάσταση'],oi.map(function(i){return [fd(i.created),esc(i.title)+(i.equip?' — '+esc(i.equip):''),IST[i.status].n]}));
  // v1.9.1: φωτογραφίες σε πλέγμα 2×3 = 6 ανά σελίδα A4
  var L=[];ss.forEach(function(s){(s.photos||[]).forEach(function(id){L.push({id:id,c:'<b>Θέση '+s.n+' · '+esc(s.pc||'—')+'</b>'+(s.found?' — '+esc(s.found):'')})})});(v.photos||[]).forEach(function(id){L.push({id:id,c:'<b>'+esc(r.code)+'</b> — γενική φωτογραφία'})});
  if(d.photos&&L.length){for(var i=0;i<L.length;i+=6)h+='<div class="pgrid">'+(i?'':'<h2 style="grid-column:1/-1;margin:0">Φωτογραφίες ('+L.length+')</h2>')+L.slice(i,i+6).map(function(x){return '<figure><img data-pimg="'+x.id+'"><figcaption contenteditable="true">'+x.c+'</figcaption></figure>'}).join('')+'</div>'}
  return h}
A.labAddPh=function(e){var c=cur();c.a.html=null;A.visitEdit(e);toast('Πάτα τη θέση του ΗΥ → «Από το άλμπουμ» ή «Φωτογραφία ΗΥ», μετά «Αποθήκευση»',5000)};
A.labReport=function(e){go('report',{d:{type:'lab',vid:e.getAttribute('data-x'),from:'2000-01-01',to:new Date().toISOString().slice(0,10),photos:true}})};
A.visitReport=A.labReport;
function buildReport(d){var h='',title=RT[d.type],sub='';var bl=function(r){return !d.b||(r&&r.b===d.b)};
  if(d.type==='room'){var r=room(d.rid);title='Ιστορικό αίθουσας '+r.code;sub=BLD[r.b].n+' · Όροφος '+esc(r.floor||'—')+' · ΗΥ '+esc(r.pc||'—')+' · Περίοδος '+fd(d.from+'T12:00')+' – '+fd(d.to+'T12:00');
    var eq=[['Τύπος συστήματος',sysOf(r).t?sysTxt(sysOf(r)):''],['Firmware iiyama',sysOf(r).t==='iiyama'?r.fw:''],['Διαδραστικός',r.iiyama],['Πληκτρολόγιο',r.kb],['Ποντίκι',r.mouse],['Ηχεία',r.speakers],['Κάμερα',r.camera],['Άλλο',r.other]].filter(function(x){return x[1]});
    if(eq.length)h+='<h2>Εξοπλισμός</h2>'+tbl(['Είδος','Στοιχεία'],eq.map(function(x){return [x[0],esc(x[1])]}));
    if(r.inv&&r.inv.pcs.length)h+='<h2>Υπολογιστές (Inventory)</h2>'+tbl(['ΗΥ','Στοιχεία','Σημαντικά ευρήματα'],r.inv.pcs.map(function(p){return [esc(p.pc)+(p.seat?'<br>θέση '+esc(p.seat):''),pcLine(p),pcFindings(p).filter(function(f){return f.imp}).map(function(f){return esc(f.t)}).join('<br>')||'—']}));
    var oi=openIssues(r.id);h+='<h2>Ανοιχτές εκκρεμότητες</h2>'+tbl(['Ημ/νία','Φθορά','Κατάσταση'],oi.map(function(i){return [fd(i.created),esc(i.title)+(i.equip?' — '+esc(i.equip):'')+phImgs(i.photos,d),IST[i.status].n]}));
    var ci=S.issues.filter(function(i){return i.roomId===r.id&&i.status==='closed'&&i.closed&&inRange(i.closed,d)});if(ci.length)h+='<h2>Φθορές που αποκαταστάθηκαν στην περίοδο</h2>'+tbl(['Αναφέρθηκε','Φθορά','Αποκατάσταση','Τι έγινε'],ci.map(function(i){return [fd(i.created),esc(i.title),fd(i.closed),esc(issFix(i))||'—']}));
    h+='<h2>Χρονολόγιο</h2>'+tbl(['Ημ/νία','Είδος','Λεπτομέρειες'],grpRows(events(function(e){return e.roomId===r.id&&inRange(e.date,d)}),d,false).reverse());
    if((r.programs||[]).length)h+='<h2>Εγκατεστημένα προγράμματα</h2>'+tbl(['Πρόγραμμα','Έκδοση','Ημ/νία'],r.programs.map(function(p){return [esc(p.name),esc(p.ver||''),fd(p.date)]}));}
  else if(d.type==='lab'){var v=null;S.visits.forEach(function(x){if(x.id===d.vid)v=x});var r=v&&room(v.roomId);if(v&&r){title=(v.seats?'Αναφορά ελέγχου εργαστηρίου ':'Αναφορά επίσκεψης ')+r.code;sub=esc(r.name||BLD[r.b].n)+' · '+BLD[r.b].n+' · '+(v.start?'Περίοδος '+esc(vPeriod(v)):fdt(v.date))+(v.open?' · <b>σε εξέλιξη (προσωρινή αναφορά)</b>':'')+' · '+(v.kind==='extra'?'Έκτακτη επίσκεψη'+(v.reason?' ('+esc(v.reason)+')':''):'Τακτικός έλεγχος');h+=labReport(v,r,d)}}
  else if(d.type==='summary'){title='Συγκεντρωτική αναφορά';sub=(d.b?BLD[d.b].n:'Όλα τα κτίρια')+' · '+fd(d.from+'T12:00')+' – '+fd(d.to+'T12:00');
    if(!d.b){var evA=events(function(e){return inRange(e.date,d)});h+='<h2>Ανά κτίριο</h2>'+tbl(['Κτίριο','Αίθουσες που ελέγχθηκαν','Επισκέψεις','Εργασίες','Νέες φθορές','Φθορές που έκλεισαν','Ανοιχτές σήμερα'],BORD.map(function(b){var rs=S.rooms.filter(function(r){return r.active&&r.b===b});if(!rs.length)return null;var eb=evA.filter(function(e){var r=room(e.roomId);return r&&r.b===b}),ins={};eb.forEach(function(e){if(e.k==='v'||e.k==='x')ins[e.roomId]=1});
      var cl=S.issues.filter(function(i){var r=room(i.roomId);if(i.status!=='closed'||!r||r.b!==b)return false;var la=i.hist[i.hist.length-1];return la&&inRange(la.d,d)}).length;
      return [BLD[b].n,Object.keys(ins).length+' / '+rs.length,eb.filter(function(e){return e.k==='v'||e.k==='x'}).length,eb.filter(function(e){return e.k==='t'&&e.o.type!=='chk'}).length,eb.filter(function(e){return e.k==='i'}).length,cl,openIssues().filter(function(i){var r=room(i.roomId);return r&&r.b===b}).length]}).filter(function(x){return x}))}
    h+=monthReport(d)}
  else if(d.type==='month'){var mk=(d.month||d.from.slice(0,7)).split('-');title='Μηνιαία αναφορά — '+MONTHS[+mk[1]-1]+' '+mk[0];sub=(d.b?BLD[d.b].n:'Όλα τα κτίρια')+' · '+fd(d.from+'T12:00')+' – '+fd(d.to+'T12:00');h+=monthReport(d)}
  else if(d.type==='period'){sub=(d.b?BLD[d.b].n:'Όλα τα κτίρια')+' · '+fd(d.from+'T12:00')+' – '+fd(d.to+'T12:00');var ev=events(function(e){return inRange(e.date,d)&&bl(room(e.roomId))});
    var cnt={v:0,x:0,t:0,i:0};ev.forEach(function(e){cnt[e.k]++});h+='<h2>Σύνοψη</h2>'+tbl(['Επιθεωρήσεις','Έκτακτες επισκέψεις','Εργασίες','Νέες φθορές'],[[cnt.v,cnt.x,cnt.t,cnt.i]]);
    h+='<h2>Ανά αίθουσα</h2>'+tbl(['Αίθουσα','Επισκέψεις','Εργασίες','Νέες φθορές','Φθορές που έκλεισαν','Ανοιχτές σήμερα'],roomTotals(ev,d,bl));
    h+='<h2>Αναλυτικά (ανά αίθουσα και ημέρα)</h2>'+tbl(['Ημ/νία','Αίθουσα','Είδος','Λεπτομέρειες'],grpRows(ev,d,true))}
  else if(d.type==='bld'){sub=(d.b?BLD[d.b].n:'Όλα τα κτίρια')+' · κατάσταση στις '+fd(now());var rs=roomsSorted(S.rooms.filter(function(r){return r.active&&bl(r)}));
    h+='<h2>Αίθουσες</h2>'+tbl(['Αίθουσα','Κτίριο / Όροφος','Τελευταία επιθεώρηση','Ανοιχτές φθορές','Κατάσταση'],rs.map(function(r){var v=lastVisit(r.id),st=roomState(r);return [esc(rlabel(r)),BLD[r.b].n+' / '+esc(r.floor||'—'),v?fd(v.date)+' ('+daysSince(v.date)+' ημ.)':'—',openIssues(r.id).map(function(i){return esc(i.title)}).join('<br>')||'—',{ok:'Εντάξει',warn:'Για έλεγχο',bad:'Με φθορά',na:'Χωρίς επιθεώρηση'}[st]]}));
    var ci=S.issues.filter(function(i){return i.status==='closed'&&i.closed&&inRange(i.closed,d)&&bl(room(i.roomId))});if(ci.length)h+='<h2>Φθορές που αποκαταστάθηκαν στην περίοδο</h2>'+tbl(['Αίθουσα','Φθορά','Αποκατάσταση','Τι έγινε'],ci.map(function(i){return [esc(rlabel(room(i.roomId))),esc(i.title),issRes(i),esc(issFix(i))||'—']}));
    var ev=events(function(e){return inRange(e.date,d)&&bl(room(e.roomId))&&e.k==='t'});h+='<h2>Εργασίες περιόδου '+fd(d.from+'T12:00')+' – '+fd(d.to+'T12:00')+'</h2>'+tbl(['Ημ/νία','Αίθουσα','Είδος','Λεπτομέρειες'],grpRows(ev,d,true))}
  else if(d.type==='issues'){sub=(d.b?BLD[d.b].n:'Όλα τα κτίρια')+' · στις '+fd(now());var l=S.issues.filter(function(i){return i.status!=='closed'&&bl(room(i.roomId))}).sort(function(x,y){return x.created<y.created?-1:1});
    h+=tbl(['Ημ/νία','Αίθουσα','Φθορά','Προτεραιότητα','Κατάσταση / τελευταία ενέργεια'],l.map(function(i){var la=i.hist[i.hist.length-1];return [fd(i.created),esc(rlabel(room(i.roomId))),esc(i.title)+(i.equip?' — '+esc(i.equip):'')+(i.details?'<br>'+esc(i.details):'')+phImgs(i.photos,d),i.prio==='high'?'Επείγουσα':'Κανονική',IST[i.status].n+(la&&la.n?'<br>'+esc(la.n):'')]}))}
  else if(d.type==='overdue'){sub=(d.b?BLD[d.b].n:'Όλα τα κτίρια')+' · στις '+fd(now());h+=tbl(['Αίθουσα','Κτίριο','Τελευταία επιθεώρηση','Ημέρες','Περίοδος'],roomsSorted(overdue().filter(bl)).map(function(r){var v=lastVisit(r.id);return [esc(rlabel(r)),BLD[r.b].n,v?fd(v.date):'Ποτέ',v?daysSince(v.date):'—',periodOf(r)]}))}
  else if(d.type==='cons'){sub=(d.b?BLD[d.b].n:'Όλα τα κτίρια')+' · '+fd(d.from+'T12:00')+' – '+fd(d.to+'T12:00');var rows=consRows(d.from,d.to+'T23:59:59Z',d.b),tot={};rows.forEach(function(x){tot[x.n]=(tot[x.n]||0)+x.q});
    h+='<h2>Σύνολα</h2>'+tbl(['Είδος','Ποσότητα'],Object.keys(tot).map(function(n){return [esc(n),tot[n]]}))+'<h2>Αναλυτικά</h2>'+tbl(['Ημ/νία','Αίθουσα','Είδος','Ποσότητα','Από'],rows.map(function(x){return [fdt(x.d),esc(rlabel(x.r)),esc(x.n),x.q,x.src]}))}
  return '<div class="rep"><div contenteditable="true" style="font-size:12px;color:#444">'+esc(S.settings.reportHead)+'</div><h1 contenteditable="true">'+esc(title)+'</h1><div contenteditable="true" style="color:#444">'+sub+'</div>'+h+
   '<h2>Σχόλια</h2><div contenteditable="true" style="min-height:40px">&nbsp;</div><div class="foot" contenteditable="true">Συντάχθηκε: '+fdt(now())+' · '+esc(S.settings.reportSign)+'<br>Class Inspection v'+VER+' · © Nikos Koukounas</div></div>'}
V.report=function(a){return {title:'Προεπισκόπηση',html:'<p class="muted">Μπορείς να αλλάξεις οποιοδήποτε κείμενο πατώντας πάνω του και να αφαιρέσεις γραμμές με το ✕.</p><div class="btns"><button class="btn" data-a="rPrint">🖨️ PDF / Εκτύπωση</button><button class="btn sec" data-a="rHtml">💾 Αποθήκευση HTML</button>'+(a.d&&a.d.type==='lab'?'<button class="btn sec" data-a="labAddPh" data-x="'+a.d.vid+'">📷 Προσθήκη φωτογραφιών / παρατηρήσεων ΗΥ</button>':'')+'</div><div class="pv" id="rep">'+(a.html||buildReport(a.d))+'</div>',after:function(){var c=cur();$('#rep').addEventListener('input',function(){c.a.html=$('#rep').innerHTML})}}};
function doPrint(html,title){var pa=$('#printArea');pa.innerHTML=html;$$('img[data-pimg]',pa).forEach(function(im){im.src=phCache[im.getAttribute('data-pimg')]||''});
  var t=document.title;document.title=title||APP;setTimeout(function(){if(NA&&NA.print)NA.print(document.title);else window.print();setTimeout(function(){document.title=t},800)},250)}

// ---------- ΡΥΘΜΙΣΕΙΣ ----------
V.settings=function(){var st=S.settings,nl=(st.consumables||[]).length+(st.programs||[]).length+['qf','qd','qn'].reduce(function(n,k){return n+(st[k]||[]).length},0);
  return {title:'Ρυθμίσεις',html:
  '<h2>Επιθεώρηση</h2><div class="list">'+lrow('☑️','Λίστα ελέγχου',st.checklist.length+' σημεία','nav','setChecklist')+lrow('⏰','Περίοδος επιθεώρησης',st.periodDays+' ημέρες','setPeriod','')+lrow('📋','Λίστες',nl+' εγγραφές: ανταλλακτικά, προγράμματα, γρήγορες παρατηρήσεις','nav','setLists')+lrow('📝','Κεφαλίδα αναφορών','Τίτλος και υπογραφή','nav','setReport')+'</div>'+
  '<h2>Δεδομένα</h2><div class="list">'+lrow('☁️','Cloud (Google Drive)',st.cloudUrl?'Συνδεδεμένο · '+(st.lastSync?fdt(st.lastSync):'—'):'Μη συνδεδεμένο','nav','setCloud','',st.cloudUrl?'':'warn')+lrow('🖥️','Εισαγωγή από Inventory','Αίθουσες, ΗΥ, ευρήματα, προγράμματα'+(st.invLast?' · '+fdt(st.invLast):''),'invImport','')+lrow('🏫','Εισαγωγή αιθουσών','Λίστα / CSV / Κενές Αίθουσες','nav','setRooms')+lrow('🧹','Έλεγχος για διπλές αίθουσες','Ενώνει αίθουσες με τον ίδιο κωδικό','dedupe','')+lrow('💾','Αντίγραφα ασφαλείας','Εξαγωγή / εισαγωγή','nav','setBackup')+'</div>'+
  '<h2>Εφαρμογή</h2><div class="list">'+lrow('⬆️','Ενημέρωση εφαρμογής','Έκδοση '+VER+(WX?' · Windows':''),'updCheck','')+lrow('ℹ️','Σχετικά & άδεια','© Nikos Koukounas','nav','about')+'</div>'}};
V.setLists=function(){var st=S.settings;return {title:'Λίστες',html:'<div class="list">'+['consumables','programs','qf','qd','qn'].map(function(k){return lrow(k==='consumables'?'🔋':k==='programs'?'💿':'⭐',SLT[k],(st[k]||[]).length+' εγγραφές','nav','setList',k)}).join('')+'</div>'}};
V.setChecklist=function(){var l=S.settings.checklist;return {title:'Λίστα ελέγχου',html:'<div class="list">'+l.map(function(c,i){return '<div class="it"><div class="bd"><input class="in" data-cl="'+i+'" value="'+esc(c.l)+'"></div><button class="btn sm sec" data-a="clMv" data-x="'+i+'|-1">▲</button><button class="btn sm sec" data-a="clMv" data-x="'+i+'|1">▼</button><button class="btn sm bad" data-a="clDel" data-x="'+i+'">✕</button></div>'}).join('')+'</div><div class="row"><input class="in grow" id="clnew" placeholder="Νέο σημείο ελέγχου"><button class="btn" data-a="clAdd">➕</button></div><div class="btns"><button class="btn ok" data-a="clSave">💾 Αποθήκευση</button><button class="btn sec" data-a="clReset">↺ Προεπιλογές</button></div>'}};
var SLT={programs:'Κατάλογος προγραμμάτων',consumables:'Ανταλλακτικά',qf:'Γρήγορα «Τι βρήκα»',qd:'Γρήγορα «Τι έκανα»',qn:'Γρήγορες γενικές παρατηρήσεις'};
V.setList=function(a){var k=a.y,l=S.settings[k]=S.settings[k]||[];return {title:SLT[k]||k,html:(k.charAt(0)==='q'?'<p class="muted">Εμφανίζονται ως κουμπιά στην επιθεώρηση. Με ⭐ «Κράτα ό,τι έγραψα» προστίθενται από την ίδια την επιθεώρηση. Με ⬆ ανεβαίνουν πρώτα.</p>':'')+'<div class="list">'+l.map(function(x,i){return '<div class="it"><div class="bd tt">'+esc(x)+'</div>'+(i?'<button class="btn sm sec" data-a="slUp" data-x="'+k+'|'+i+'">⬆</button>':'')+'<button class="btn sm bad" data-a="slDel" data-x="'+k+'|'+i+'">✕</button></div>'}).join('')+'</div><div class="row"><input class="in grow" id="slnew" placeholder="Νέο"><button class="btn" data-a="slAdd" data-x="'+k+'">➕</button></div>'}};
V.setReport=function(){return {title:'Κεφαλίδα αναφορών',html:'<div class="card"><label class="f">Κεφαλίδα</label><input class="in" id="rh" value="'+esc(S.settings.reportHead)+'"><label class="f">Υπογραφή</label><input class="in" id="rs" value="'+esc(S.settings.reportSign)+'"></div><div class="btns"><button class="btn ok" data-a="rhSave">💾 Αποθήκευση</button></div>'}};
V.setRooms=function(){return {title:'Εισαγωγή αιθουσών',html:'<div class="card"><b>Επικόλληση λίστας</b><p class="muted">Μία αίθουσα ανά γραμμή: <code>Κωδικός; Κτίριο; Όροφος; Όνομα</code> (το κτίριο ως Ν, Δ, Γ, Λ ή ολογράφως). Επικόλληση από Excel (στήλες) δουλεύει επίσης. Αν λείπει το κτίριο, βγαίνει από το πρώτο γράμμα του κωδικού. Υπάρχουσες αίθουσες ενημερώνονται, δεν διπλασιάζονται.</p><textarea class="in" id="rpaste" style="min-height:160px" placeholder="Γ101;Γ;1ος;Εργαστήριο"></textarea><div class="btns"><button class="btn" data-a="roomsPaste">⬇ Εισαγωγή</button><button class="btn sec" data-a="roomsFile">📂 Από αρχείο (CSV / JSON / Κενές Αίθουσες)</button></div></div>'}};
V.setCloud=function(){var s=S.settings;return {title:'Cloud (Google Drive)',html:'<div class="card"><p class="muted">Συγχρονισμός με το Google Drive μέσω του Apps Script «ClassInspection-Cloud», χωρίς λογαριασμό Google στο tablet. Οδηγίες στο αρχείο ODIGIES_Cloud.txt.</p>'+(WX?'<p class="muted">Έκδοση Windows: οι ρυθμίσεις έρχονται από τον εκκινητή. Για μόνιμη αλλαγή άνοιξε από το μενού Έναρξη «Class Inspection - Ρυθμίσεις cloud».</p>':'')+'<label class="f">URL του Apps Script (…/exec)</label><input class="in" id="cu" value="'+esc(s.cloudUrl)+'"><label class="f">Κλειδί πρόσβασης</label><input class="in" id="ck" value="'+esc(s.cloudKey)+'"><label class="row" style="margin-top:12px"><input type="checkbox" id="ca"'+(s.autoSync?' checked':'')+' style="width:26px;height:26px"> Αυτόματος συγχρονισμός μετά από κάθε αλλαγή</label><div class="muted" style="margin-top:8px">Τελευταίος συγχρονισμός: '+(s.lastSync?fdt(s.lastSync):'—')+'</div>'+qrQInfo()+'</div>'+(s.cloudUrl?'<div class="card"><b>🔗 Κοινό cloud για Inventory και MyTools</b><p class="muted">Ο κωδικός σύνδεσης περιέχει το URL και το κλειδί. Τον επικολλάς ίδιο στο Inventory και στο MyTools (Ρυθμίσεις → «Κοινό cloud»). Για τους υπολογιστές των εργαστηρίων προτίμησε το «κλειδί υπολογιστών» (ιδιότητα PCKEY του Apps Script): επιτρέπει μόνο ανάγνωση της κάρτας ΗΥ/αίθουσας και αποστολή κατάστασης, όχι πρόσβαση σε όλα τα δεδομένα.</p><label class="f">Κλειδί υπολογιστών (PCKEY, προαιρετικό)</label><input class="in" id="cpk" placeholder="κενό = το κύριο κλειδί"><div class="btns"><button class="btn" data-a="anagCopy">📋 Αντιγραφή κωδικού σύνδεσης</button></div></div>':'')+'<div class="btns"><button class="btn ok" data-a="cloudSave">💾 Αποθήκευση & δοκιμή</button><button class="btn" data-a="syncNow">⇅ Συγχρονισμός τώρα</button><button class="btn sec" data-a="cloudPhotos">📷 Ανέβασμα φωτογραφιών</button></div>'}};
V.setBackup=function(){return {title:'Αντίγραφα ασφαλείας',html:'<div class="card"><p class="muted">Το αρχείο περιέχει όλα τα δεδομένα (και τις φωτογραφίες, αν το επιλέξεις). Στο Android αποθηκεύεται στις Λήψεις › ClassInspection.</p><div class="btns"><button class="btn" data-a="expAll" data-x="0">⬇ Εξαγωγή (χωρίς φωτογραφίες)</button><button class="btn" data-a="expAll" data-x="1">⬇ Εξαγωγή με φωτογραφίες</button><button class="btn sec" data-a="impAll">⬆ Εισαγωγή αρχείου</button></div></div>'}};
V.about=function(){return {title:'Σχετικά',html:'<div class="card"><h3>'+APP+' v'+VER+'</h3><p>Ημερολόγιο επιθεωρήσεων και εργασιών IT ανά αίθουσα.</p><p><b>© 2026 Nikos Koukounas.</b> Με επιφύλαξη παντός δικαιώματος. Απαγορεύεται η αντιγραφή, τροποποίηση, αναδημοσίευση ή αναπαραγωγή του κώδικα ή μέρους του, και η χρήση του για εκπαίδευση ή αναπαραγωγή από συστήματα τεχνητής νοημοσύνης, χωρίς γραπτή άδεια του δημιουργού (ν.2121/1993).</p><p class="muted">Build '+BUILD+(WX?' · Windows (ClassInspection.exe '+esc(WX.exe||'')+')':'')+'</p><p class="muted">Περιλαμβάνει: jsQR (Apache-2.0, © Cosmo Wolfe), qrcode-generator (MIT, © Kazuhiko Arase).</p></div>'}};

// ---------- overlay / διάλογοι ----------
function overlay(html){closeOverlay();var o=document.createElement('div');o.className='ov';o.id='ov';o.innerHTML='<div class="dlg">'+html+'</div>';o.onclick=function(e){if(e.target===o)closeOverlay()};document.body.appendChild(o)}
function closeOverlay(){if($('#cam')){camClose();return true}var o=$('#ov');if(o){o.remove();return true}return false}
function ask(msg,cb,okTxt){overlay('<h3>'+msg+'</h3><div class="btns"><button class="btn bad" id="askOk">'+(okTxt||'Ναι')+'</button><button class="btn sec" data-a="ovClose">Άκυρο</button></div>');$('#askOk').onclick=function(){closeOverlay();cb()}}
function prompt2(title,val,cb,type){overlay('<h3>'+title+'</h3><input class="in" id="pIn" type="'+(type||'text')+'" value="'+esc(val)+'"><div class="btns"><button class="btn ok" id="pOk">OK</button><button class="btn sec" data-a="ovClose">Άκυρο</button></div>');var i=$('#pIn');i.focus();$('#pOk').onclick=function(){var v=i.value;closeOverlay();cb(v)}}

// ---------- αρχεία ----------
function b64utf8(s){return btoa(unescape(encodeURIComponent(s)))}
function saveFile(name,text,mime){if(NA&&NA.saveFile){var r=NA.saveFile(name,b64utf8(text),mime||'application/json');toast(r||('Αποθηκεύτηκε: Λήψεις/ClassInspection/'+name),4000);return}
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime||'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500)}
function readFileText(f){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result)};r.onerror=rej;r.readAsText(f)})}
function stamp(){var d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'_'+pad(d.getHours())+pad(d.getMinutes())}

// ---------- εισαγωγές ----------
var BMAP={'Ν':'N','N':'N','ΝΗΠ':'N','Δ':'D','D':'D','ΔΗΜ':'D','Γ':'G','G':'G','ΓΥΜ':'G','Λ':'L','L':'L','ΛΥΚ':'L','Χ':'X','X':'X','ΑΛΛ':'X'};
function normB(s,code){s=String(s||'').trim().toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'');if(s){for(var k in BMAP)if(s.indexOf(k)===0)return BMAP[k]}var c=String(code||'').trim().toUpperCase().charAt(0);return BMAP[c]||'X'}
function guessFloor(code){var m=/(\d)\d\d/.exec(code||'');if(!m)return '';return m[1]==='0'?'Υπόγειο':m[1]==='1'?'Ισόγειο':(+m[1]-1)+'ος'}
function codeLoc(code){var m=/^([ΔΓΛΝDGLN])\s*-?\s*(\d)\d\d(?!\d)/i.exec(String(code||'').trim());if(!m)return null;return {b:LATB[m[1].toUpperCase()],floor:guessFloor(m[2]+'00')}}
function fixLoc(r){if(!r||r.locLock)return false;var l=codeLoc(r.code),ch=false;if(!l)return false;if(l.b&&r.b!==l.b){r.b=l.b;ch=true}if(r.floor!==l.floor){r.floor=l.floor;ch=true}return ch}
function fixAllLoc(){var n=0;S.rooms.forEach(function(r){var f=r.floor?normFloor(r.floor):'',c=false;if(f!==(r.floor||'')){r.floor=f;c=true}if(fixLoc(r))c=true;if(c){touch(r);n++}});return n}
function invFixLoc(o,pc){var lc=latinCode(pc),d=(/\d{3}/.exec(o.room)||[''])[0];if(lc&&d&&lc.slice(1,4)===d&&/^[^\d]?\d{3}[A-ZΑ-Ω]?$/.test(o.room))o.room=lc;var l=codeLoc(o.room);if(l){o.b=l.b;o.floor=l.floor}}
function oldGuessFloor(code){var m=/(\d)\d\d/.exec(code||'');if(!m)return '';return m[1]==='0'?'Ισόγειο':m[1]+'ος'}
function upsertRoom(code,b,floor,name){code=String(code||'').trim();if(!code)return 0;var r=roomByCode(code);if(r){if(!r.locLock){if(b)r.b=b;if(floor)r.floor=normFloor(floor);fixLoc(r)}if(name)r.name=name;touch(r);return 0}
  r=newRoom(code,b||normB('',code),normFloor(floor)||guessFloor(code));fixLoc(r);if(name)r.name=name;S.rooms.push(r);return 1}
function importRoomsText(t){var n=0,u=0;t.split(/\r?\n/).forEach(function(line){if(!line.trim())return;var p=line.split(/[;\t]|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(function(x){return x.replace(/^"|"$/g,'').trim()});
  if(/^(κωδ|code|αιθ)/i.test(p[0]))return;var c=upsertRoom(p[0],p[1]?normB(p[1],p[0]):'',p[2],p[3]);c?n++:u++});save();return [n,u]}
function importRoomsJson(o){var n=0,u=0,list=[];(function walk(x,depth){if(!x||depth>6)return;if(Array.isArray(x)){x.forEach(function(y){walk(y,depth+1)});return}if(typeof x!=='object')return;
  var code=x.code||x.kodikos||x.room||x.aithousa||x['αίθουσα']||x.name&&/^[ΑΒΓΔΛΝA-Z]{1,3}\s?\d{2,4}/i.test(x.name)&&x.name;
  if(code&&typeof code==='string'){list.push({c:code,b:x.building||x.ktirio||x.b||x['κτίριο']||'',f:x.floor||x.orofos||x['όροφος']||'',n:x.title||x.descr||x.perigrafi||''})}
  else Object.keys(x).forEach(function(k){walk(x[k],depth+1)})})(o,0);
  list.forEach(function(x){var c=upsertRoom(x.c,x.b?normB(x.b,x.c):'',String(x.f||''),x.n);c?n++:u++});save();return [n,u]}
function importRoomsHtml(t){var m=t.match(/[ΑΒΓΔΛΝ]\d{3}[Α-Ω]?/g)||[],seen={},n=0;m.forEach(function(c){if(seen[c])return;seen[c]=1;n+=upsertRoom(c,'','','')});save();return [n,Object.keys(seen).length-n]}
// ---------- INVENTORY (Anagennisi Inventory: <ΗΥ>_Pc.info / <ΗΥ>_Lap.Info, JSON) ----------
var GRL={D:'Δ',G:'Γ',L:'Λ',N:'Ν'},LATB={D:'D',Δ:'D',G:'G',Γ:'G',L:'L',Λ:'L',N:'N',Ν:'N'};
var PNOISE=/Redistributable|^Update for|Runtime|Driver|Health Tools|Βοηθός εγκατάστασης|Έλεγχος λειτουργίας|WebView2|\.NET|Hotfix|Language Pack|\bMUI\b|Help Viewer|^Security Update|^Service Pack|KB\d{6,}/i;
var INV_IMP=/Σφάλματα δίσκου|Μπλε οθόνες|χωρίς λειτουργία αφής|Λείπουν υποχρεωτικά|χωρίς ενεργή άδεια|Συσκευές με πρόβλημα|Τελευταία ενημέρωση Windows/i;
function normFloor(f){f=String(f||'').trim();if(!f)return '';var s=f.toLowerCase();if(/υπ[οό]γ/.test(s))return 'Υπόγειο';if(/ισ[οό]γ/.test(s))return 'Ισόγειο';var m=/(\d+)/.exec(s);return m?m[1]+'ος':f}
function invRoomCode(room,b,seat){room=String(room||'').trim();seat=String(seat||'').trim();if(!room)return '';var m=/^([A-Za-zΑ-Ωα-ω]{0,2})\s*-?\s*(\d{3})([A-ZΑ-Ω]?)$/i.exec(room);
  if(m){var p=GRL[b]||GRL[LATB[m[1].toUpperCase()]]||m[1].toUpperCase();return p+m[2]+(m[3]||'').toUpperCase()}
  return (GRL[b]?GRL[b]+'-':'')+room.split(/\s+/).slice(0,3).join(' ')+(seat&&!/^\d+$/.test(seat)&&!/spare/i.test(seat)?' · '+seat:'')}
function invDisp(d){return d?[d.Manufacturer,d.Model].filter(function(x){return x&&String(x).replace(/[\s\u0000]/g,'')}).join(' ')+(d.SizeInch?' '+d.SizeInch+'″':''):''}
function invRec(x){if(!x||typeof x!=='object'||typeof x.Name!=='string'||!(x.Manual||x.SchemaVersion))return null;
  var m=x.Manual||{},s=x.System||{},u=x.Updates||{},os=x.OS||{},mons=(x.Monitors||[]).filter(Boolean);
  var grp=String(x.Group||''),b=normB(m.Building||(/laptop|χωρίς/i.test(grp)?'':grp),'');
  var disp=mons.filter(function(d){return d.Interactive})[0]||null;
  var issues=(x.Issues||[]).map(function(i){return {l:i.Level||1,t:String(i.Text||'')}}).filter(function(i){return i.t});
  var seen={},progs=[];(x.Software||[]).forEach(function(p){var n=String(p&&(p.Name||p.DisplayName)||'').trim();if(!n||PNOISE.test(n)||seen[n.toLowerCase()])return;seen[n.toLowerCase()]=1;progs.push({name:n,ver:String(p.Version||'')})});
  var o={pc:x.Name.trim(),lap:/laptop/i.test(x.Type||'')||/_Lap$/i.test(x.Name),b:b,floor:normFloor(m.Floor),room:invRoomCode(m.Room,b,m.Seat),roomRaw:String(m.Room||''),seat:String(m.Seat||'').trim(),note:String(m.Notes||'').trim(),
   spare:/spare|απόθεμα|ανταλλακτ/i.test((m.Seat||'')+' '+(m.Notes||'')),date:x.CollectedAt||'',
   model:([s.Manufacturer,s.Model].filter(function(v){return v&&String(v).trim()}).join(' ')||s.BaseBoard||'').trim(),cpu:(x.CPU||{}).Name||'',ram:(x.Memory||{}).TotalGB||'',
   os:[os.Caption,os.DisplayVersion].filter(Boolean).join(' '),win11:(x.Win11||{}).Verdict||'',disp:invDisp(disp),mons:mons.map(invDisp).filter(Boolean),touch:x.Touch?!!x.Touch.Present:null,
   upd:{kb:u.LastHotfix||'',date:u.LastHotfixDate||'',reboot:!!u.PendingReboot},boot:(x.Boot||{}).MedianSec||null,rd:rdNorm((x.RustDesk||{}).Id),ip:ipOf((x.Network||{}).PrimaryIPv4),vy:vyFromInv(x.Veyon),net:x.Network?('gateway '+(x.Network.GatewayPing||'—')+' · internet '+(x.Network.InternetDNS||'—')):'',issues:issues,progs:progs};invFixLoc(o,o.pc);return o}
function invParse(text){var recs=[];text=String(text||'').replace(/^﻿/,'');var o;try{o=JSON.parse(text)}catch(e){o=null}
  if(o){(function walk(x,d){if(!x||d>6)return;if(Array.isArray(x)){x.forEach(function(y){walk(y,d+1)});return}if(typeof x!=='object')return;var r=invRec(x);if(r){recs.push(r);return}
    var nm=x.ComputerName||x.computerName||x.PCName||x.Hostname||x.hostname||(x.System&&(x.System.ComputerName||x.System.Name));
    if(nm&&typeof nm==='string'){var pg=x.Programs||x.Software||x.InstalledPrograms||x.Apps||[];if(!Array.isArray(pg))pg=Object.keys(pg).map(function(k){return {Name:k,Version:pg[k]}});
      recs.push({pc:nm.trim(),b:'',floor:'',room:'',seat:'',note:'',date:x.Date||x.CollectedAt||'',model:(x.System&&x.System.Model)||x.Model||'',issues:[],upd:null,legacy:true,
        progs:pg.map(function(p){return typeof p==='string'?{name:p,ver:''}:{name:p.Name||p.DisplayName||p.name||'',ver:p.Version||p.DisplayVersion||p.version||''}}).filter(function(p){return p.name&&!PNOISE.test(p.name)})});return}
    Object.keys(x).forEach(function(k){walk(x[k],d+1)})})(o,0)}
  else text.split(/\r?\n/).forEach(function(l){var p=l.split(/[;\t,]/);if(p[0]&&p[0].trim()&&!/name|όνομα/i.test(p[0]))recs.push({pc:p[0].trim(),model:(p[1]||'').trim(),room:'',progs:[],issues:[],legacy:true})});
  return recs}
function pcHome(pc){pc=String(pc||'').toUpperCase();var f=null;S.rooms.forEach(function(r){if(f)return;if(r.pc&&r.pc.toUpperCase()===pc)f=r;else (r.inv&&r.inv.pcs||[]).forEach(function(p){if(p.pc.toUpperCase()===pc)f=r})});return f}
function latinCode(pc){var m=/^([DGLN])[-_]?(\d{3})([A-Z]?)$/i.exec(pc||'');return m?GRL[m[1].toUpperCase()]+m[2]+(m[3]||'').toUpperCase():''}
function invImportRecs(recs,src){var st={total:recs.length,pcs:0,lap:0,spare:0,matched:0,newRooms:[],unmatched:[],progs:0,moved:[]},touched={};
  recs.forEach(function(x){if(x.lap){st.lap++;return}if(x.spare){st.spare++;return}st.pcs++;
    var r=null,lb=labOfPc(x.pc);if(lb){r=roomByLab(lb);if(!r){ensureLabs(S);r=roomByLab(lb)}if(x.floor&&!r.floor)r.floor=x.floor;x.floor='';x.room=lb}
    if(!r&&x.room)r=roomByCode(x.room);if(!r)r=roomByCode(latinCode(x.pc))||null;if(!r&&!x.room)r=pcHome(x.pc)||roomByCode(x.pc)||roomByCode(x.pc.replace(/[-_ ].*$/,''));
    if(!r&&x.room){r=newRoom(x.room,x.b||normB('',x.room),x.floor||guessFloor(x.room));r.auto=true;if(!/\d{3}/.test(x.room)&&x.note)r.name=x.note;S.rooms.push(r);st.newRooms.push(x.room)}
    if(!r){st.unmatched.push(x.pc);return}
    var old=pcHome(x.pc);if(old&&old!==r&&old.inv){old.inv.pcs=old.inv.pcs.filter(function(p){return p.pc.toUpperCase()!==x.pc.toUpperCase()});if(old.pc&&old.pc.toUpperCase()===x.pc.toUpperCase())old.pc='';touch(old);touched[old.id]=old;st.moved.push(x.pc+' → '+r.code)}
    st.matched++;if(!r.locLock){if(x.floor)r.floor=x.floor;if(x.b&&x.b!=='X'&&BLD[x.b])r.b=x.b;fixLoc(r)}
    if(x.legacy){if(!r.pc||r.pc===r.code)r.pc=x.pc;var dt=x.date&&!isNaN(new Date(x.date))?new Date(x.date).toISOString():now();x.progs.forEach(function(p){addProgram(r,p.name,p.ver,'inventory',dt);st.progs++});touch(r);return}
    r.inv=r.inv||{pcs:[]};var cur=null;r.inv.pcs.forEach(function(p){if(p.pc.toUpperCase()===x.pc.toUpperCase())cur=p});
    if(cur&&String(cur.date)>String(x.date))return;
    var rec={pc:x.pc,seat:x.seat,note:x.note,date:x.date,model:x.model,boot:x.boot||null,net:x.net||'',cpu:x.cpu,ram:x.ram,os:x.os,win11:x.win11,disp:x.disp,mons:x.mons,touch:x.touch,upd:x.upd,issues:x.issues,pn:x.progs.map(function(p){return p.name+'\t'+p.ver}),rd:x.rd||(cur&&cur.rd)||'',ip:x.ip||(cur&&cur.ip)||'',ipOld:ipPrev(x.ip,cur),ipAt:ipWhen(x.ip,cur,x.date),vy:x.vy||(cur&&cur.vy)||null};
    if(cur)r.inv.pcs[r.inv.pcs.indexOf(cur)]=rec;else r.inv.pcs.push(rec);touched[r.id]=r});
  Object.keys(touched).forEach(function(id){var r=touched[id];if(!r.inv)return;var pcs=r.inv.pcs;pcs.sort(function(a,b){return (b.disp?1:0)-(a.disp?1:0)||cmpStr(a.pc,b.pc)});
    r.inv.date=pcs.reduce(function(m,p){return String(p.date)>m?String(p.date):m},'');r.inv.src=src||'';
    if(pcs.length&&(!r.pc||r.pc===r.code||!pcs.some(function(p){return p.pc.toUpperCase()===String(r.pc).toUpperCase()})))r.pc=pcs[0].pc;
    var main=pcs.filter(function(p){return p.disp})[0];if(main&&!r.iiyama)r.iiyama=main.disp;
    var u={};pcs.forEach(function(p){(p.pn||[]).forEach(function(s){var a=s.split('\t');if(!u[a[0].toLowerCase()])u[a[0].toLowerCase()]={n:a[0],v:a[1]||''}})});
    r.programs=(r.programs||[]).filter(function(p){return p.src!=='inventory'||u[p.name.toLowerCase()]});
    Object.keys(u).forEach(function(k){var ex=null;r.programs.forEach(function(p){if(p.name.toLowerCase()===k)ex=p});if(ex){if(u[k].v&&ex.ver!==u[k].v){ex.ver=u[k].v;ex.date=r.inv.date||now()}if(ex.src!=='manual'&&ex.src!=='task')ex.src='inventory'}else{r.programs.push({name:u[k].n,ver:u[k].v,date:r.inv.date||now(),src:'inventory'});st.progs++}});
    if(isLab(r)&&!r.seatsUser){var mx=0;r.inv.pcs.forEach(function(p){var n=parseInt(p.seat,10)||parseInt((/(\d+)$/.exec(p.pc)||[])[1],10)||0;if(n<=30&&n>mx)mx=n});if(mx)r.seats=mx}
    sysApplyGuess(r);touch(r)});
  S.rooms.slice().forEach(function(r){if(r.auto&&(!r.inv||!r.inv.pcs.length)&&!S.visits.concat(S.tasks,S.issues).some(function(o){return o.roomId===r.id})){S.rooms.splice(S.rooms.indexOf(r),1);S.del[r.id]=now();var i=st.newRooms.indexOf(r.code);if(i>=0)st.newRooms.splice(i,1)}});
  S.settings.invLast=now();save();return st}
function importInventory(text){return invImportRecs(invParse(text),'file')}
function updAge(p){if(!p||!p.upd||!p.upd.date)return null;var a=new Date(p.upd.date),b=p.date?new Date(p.date):new Date();return isNaN(a)||isNaN(b)?null:Math.max(0,Math.floor((b-a)/864e5))}
function pcFindings(p){var f=[];var a=updAge(p);if(a!=null&&a>30)f.push({imp:1,t:'Χωρίς ενημέρωση Windows '+a+' ημέρες (στην καταγραφή '+fd(p.date)+')'});
  (p.issues||[]).forEach(function(i){if(/Τελευταία ενημέρωση Windows/.test(i.t))return;f.push({imp:INV_IMP.test(i.t)?1:0,t:i.t})});return f}
function roomFindings(r){var out=[];(r&&r.inv&&r.inv.pcs||[]).forEach(function(p){pcFindings(p).forEach(function(f){if(f.imp)out.push({pc:p.pc,t:f.t})})});return out}
function invRooms(){return roomsSorted(S.rooms.filter(function(r){return r.active&&roomFindings(r).length}))}
function pcLine(p){var a=updAge(p);return esc(p.model||'—')+(p.cpu?' · '+esc(p.cpu.replace(/\(R\)|\(TM\)|CPU|@.*$/g,'').replace(/\s+/g,' ').trim()):'')+(p.ram?' · '+p.ram+' GB':'')+'<br>'+esc(p.os||'')+(p.win11?' · Win11: '+esc(p.win11):'')+
  '<br>Τελευταία ενημέρωση: '+(p.upd&&p.upd.kb?esc(p.upd.kb)+' · '+fd(p.upd.date)+(a!=null?' ('+a+' ημ. πριν την καταγραφή)':''):'—')+(p.upd&&p.upd.reboot?' <span class="tag warn">εκκρεμεί επανεκκίνηση</span>':'')+
  (p.disp?'<br>Διαδραστικός: '+esc(p.disp)+(p.touch===false?' <span class="tag bad">χωρίς αφή</span>':''):'')+(p.mons&&p.mons.length&&!p.disp?'<br>Οθόνη: '+esc(p.mons.join(', ')):'')+(p.ip?'<br>IP: '+esc(p.ip)+ipChg(p):'')+(p.vy?'<br>'+esc(vyTxt(p.vy)):'')}
// ---------- RustDesk (v1.8): απομακρυσμένη σύνδεση στον ΗΥ από το tablet ----------
function rdNorm(v){var t=String(v==null?'':v).replace(/\s/g,'');return /^[A-Za-z0-9_-]{6,16}$/.test(t)?t:''}
function rdFmt(v){var d=rdNorm(v);if(/^\d{9}$/.test(d))return d.slice(0,3)+' '+d.slice(3,6)+' '+d.slice(6);if(/^\d{10}$/.test(d))return d.slice(0,1)+' '+d.slice(1,4)+' '+d.slice(4,7)+' '+d.slice(7);return d}
function rdPcs(r){return ((r&&r.inv&&r.inv.pcs)||[]).filter(function(p){return p.rd})}
function rdBtn(r,p,cls){return '<button class="btn sm '+(cls||'')+'" data-a="rdOpen" data-x="'+r.id+'" data-y="'+esc(p.pc)+'">🖧 '+esc(p.pc)+' <span style="opacity:.75;font-weight:400">'+esc(rdFmt(p.rd))+'</span></button>'}
function rdRow(r,p){return '<div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">'+(p.rd?rdBtn(r,p):'<span class="muted">RustDesk: χωρίς ID</span>')+'<button class="btn sm sec" data-a="rdEdit" data-x="'+r.id+'" data-y="'+esc(p.pc)+'">✏ ID</button></div>'}
function rdCard(r){var l=((r&&r.inv&&r.inv.pcs)||[]).filter(function(p){return p.rd||p.ip||p.vy});if(!l.length)return '';return '<div class="card"><b>🖧 Σύνδεση με τους υπολογιστές</b><div class="list" style="margin-top:6px">'+l.map(function(p){return '<div class="it" style="align-items:flex-start"><span class="ic">🖥️</span><div class="bd"><div class="tt"><a href="#" data-a="pcGo" data-x="'+esc(p.pc)+'">'+esc(p.pc)+'</a>'+(p.seat?' <span class="muted">θέση '+esc(p.seat)+'</span>':'')+'</div><div class="ss">IP: '+esc(p.ip||'—')+ipChg(p)+'<br>Veyon: '+(p.vy?esc(vyTxt(p.vy)):'δεν βρέθηκε')+'</div><div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">'+(p.rd?rdBtn(r,p):'<span class="muted">RustDesk: χωρίς ID</span>')+'</div></div></div>'}).join('')+'</div><div class="muted" style="margin-top:6px">Το κουμπί ανοίγει το RustDesk του tablet με τον ΗΥ (το ID αντιγράφεται και στο πρόχειρο). Το Veyon δεν έχει εφαρμογή για tablet: εδώ φαίνονται τα στοιχεία του για τον Veyon Master.</div></div>'}
function rdFind(rid,pc){var r=room(rid),f=null;((r&&r.inv&&r.inv.pcs)||[]).forEach(function(p){if(p.pc.toUpperCase()===String(pc).toUpperCase())f=p});return {r:r,p:f}}
function rdCopy(t){try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).catch(function(){});return}}catch(e){}
  try{var x=document.createElement('textarea');x.value=t;x.style.position='fixed';x.style.opacity='0';document.body.appendChild(x);x.select();document.execCommand('copy');x.remove()}catch(e){}}
A.rdOpen=function(e){var o=rdFind(e.getAttribute('data-x'),e.getAttribute('data-y'));if(!o.p||!o.p.rd){toast('Δεν υπάρχει RustDesk ID');return}
  var id=rdNorm(o.p.rd),uri='rustdesk://connection/new/'+id;rdCopy(id);
  var C=window.CIA;
  if(C&&C.openUri){var res=String(C.openUri(uri));if(res==='ok'){toast('🖧 Άνοιγμα RustDesk για '+o.p.pc+' · ID '+rdFmt(id),3500);return}
    overlay('<h3>Δεν βρέθηκε το RustDesk</h3><p>Εγκατάστησε στο tablet την εφαρμογή <b>RustDesk Remote Desktop</b> (Google Play, F-Droid ή GitHub) και ξαναπάτα το κουμπί.</p><p>Το ID <b>'+esc(rdFmt(id))+'</b> αντιγράφηκε στο πρόχειρο.</p><div class="btns"><button class="btn" data-a="ovClose">OK</button></div>');return}
  toast('ID '+rdFmt(id)+' στο πρόχειρο · άνοιγμα RustDesk…',3500);location.href=uri};
A.rdEdit=function(e){var rid=e.getAttribute('data-x'),pc=e.getAttribute('data-y'),o=rdFind(rid,pc);if(!o.p)return;
  overlay('<h3>RustDesk ID · '+esc(pc)+'</h3><p class="muted">Συνήθως έρχεται μόνο του από το Inventory ή το MyTools. Γράψε το εδώ αν ο ΗΥ δεν το στέλνει (π.χ. παλιό RustDesk). Το βλέπεις στο RustDesk του ΗΥ, στο «Το ID σας».</p><input class="in" id="rdid" autocapitalize="off" autocomplete="off" placeholder="π.χ. 123 456 789" value="'+esc(rdFmt(o.p.rd))+'"><div class="btns"><button class="btn" data-a="rdSave" data-x="'+rid+'" data-y="'+esc(pc)+'">💾 Αποθήκευση</button>'+(o.p.rd?'<button class="btn sec" data-a="rdSave" data-x="'+rid+'" data-y="'+esc(pc)+'" data-z="del">🗑 Αφαίρεση</button>':'')+'<button class="btn sec" data-a="ovClose">Άκυρο</button></div>')};
A.rdSave=function(e){var o=rdFind(e.getAttribute('data-x'),e.getAttribute('data-y'));if(!o.p)return;var del=e.getAttribute('data-z')==='del',v=del?'':rdNorm(($('#rdid')||{}).value);
  if(!del&&!v){toast('Μη έγκυρο ID (6–16 ψηφία ή λατινικοί χαρακτήρες)');return}
  o.p.rd=v;touch(o.r);save();closeOverlay();render();toast(del?'Αφαιρέθηκε':'💾 Αποθηκεύτηκε')};
V.pcs=function(a){var r=room(a.y),pcs=(r.inv&&r.inv.pcs)||[];
  var h='<p class="muted">Από το Inventory · τελευταία καταγραφή '+fdt(r.inv&&r.inv.date)+'. Τα στοιχεία ενημερώνονται σε κάθε νέα εισαγωγή.</p>';
  h+=pcs.length?'<div class="list">'+pcs.map(function(p){var f=pcFindings(p);return '<div class="it" style="align-items:flex-start"><span class="ic">🖥️</span><div class="bd"><div class="tt"><a href="#" data-a="pcGo" data-x="'+esc(p.pc)+'">'+esc(p.pc)+'</a>'+(p.seat?' <span class="muted">θέση '+esc(p.seat)+'</span>':'')+(p.note?' <span class="muted">'+esc(p.note)+'</span>':'')+'</div><div class="ss">'+pcLine(p)+'<br>Καταγραφή: '+fdt(p.date)+'</div>'+rdRow(r,p)+pcLogHtml(p.pc)+
    (f.length?'<div style="margin-top:6px">'+f.map(function(x){return '<div class="row" style="gap:6px;margin:3px 0"><span class="tag '+(x.imp?'warn':'blue')+'">'+(x.imp?'⚠':'ℹ')+'</span><span class="grow">'+esc(x.t)+'</span>'+(x.imp?'<button class="btn sm sec" data-a="invIssue" data-x="'+r.id+'" data-y="'+esc(p.pc)+'" data-z="'+esc(x.t)+'">➕ Εκκρεμότητα</button>':'')+'</div>'}).join('')+'</div>':'')+'</div></div>'}).join('')+'</div>':'<div class="empty">Δεν υπάρχουν στοιχεία Inventory για αυτή την αίθουσα.</div>';
  return {title:'Υπολογιστές '+r.code,html:h}};
V.invFind=function(){var l=invRooms();return {title:'Ευρήματα Inventory',html:'<p class="muted">Μόνο τα σημαντικά: ΗΥ που στην καταγραφή ήταν πάνω από 30 ημέρες χωρίς ενημέρωση Windows, σφάλματα δίσκου, μπλε οθόνες, διαδραστικός χωρίς αφή, συσκευές με πρόβλημα, άδειες Office, υποχρεωτικά προγράμματα που λείπουν.</p>'+(l.length?'<div class="list">'+l.map(function(r){var f=roomFindings(r);return '<div class="it click" data-a="nav" data-x="pcs" data-y="'+r.id+'"><span class="ic">🖥️</span><div class="bd"><div class="tt">'+esc(rlabel(r))+' <span class="tag warn">'+f.length+'</span></div><div class="ss">'+f.slice(0,4).map(function(x){return esc(x.pc)+': '+esc(x.t)}).join('<br>')+(f.length>4?'<br>…':'')+'</div></div></div>'}).join('')+'</div>':'<div class="empty">Κανένα σημαντικό εύρημα. 👍</div>')+
  '<div class="btns"><button class="btn" data-a="invImport">🖥️ Εισαγωγή / ενημέρωση από Inventory</button></div>'}};
A.invIssue=function(e){var rid=e.getAttribute('data-x'),pc=e.getAttribute('data-y'),t=e.getAttribute('data-z');
  if(S.issues.some(function(i){return i.roomId===rid&&i.status!=='closed'&&i.title===t&&i.equip===pc})){toast('Υπάρχει ήδη ανοιχτή εκκρεμότητα');return}
  var d=now();S.issues.push(touch({id:uid('i'),roomId:rid,created:d,title:t,equip:pc,prio:'normal',details:'Από το Inventory',status:'open',photos:[],hist:[{d:d,s:'open',n:'Από εύρημα Inventory'}]}));save();toast('🔴 Καταγράφηκε ως εκκρεμότητα')};
function invReport(st){return '<h3>Εισαγωγή από Inventory</h3><p>Αρχεία / υπολογιστές: <b>'+st.total+'</b><br>Επιτραπέζιοι ΗΥ σε αίθουσες: <b>'+st.matched+'</b>'+(st.lap?'<br>Λάπτοπ (παραλείφθηκαν, ανήκουν στη Διάθεση Λάπτοπ): <b>'+st.lap+'</b>':'')+(st.spare?'<br>Εφεδρικοί στην αποθήκη (spare): <b>'+st.spare+'</b>':'')+'<br>Νέα προγράμματα: <b>'+st.progs+'</b></p>'+
  (st.newRooms.length?'<p><b>Νέες αίθουσες ('+st.newRooms.length+'):</b><br>'+st.newRooms.map(esc).join(', ')+'</p>':'')+(st.moved.length?'<p><b>Μετακινήθηκαν:</b><br>'+st.moved.map(esc).join('<br>')+'</p>':'')+
  (st.unmatched.length?'<p><b>Χωρίς αίθουσα:</b> '+st.unmatched.map(esc).join(', ')+'<br><span class="muted">Συμπλήρωσε την αίθουσα στο Inventory (Manual › Room).</span></p>':'')+'<div class="btns"><button class="btn" data-a="ovClose">OK</button></div>'}
function pickFiles(accept,cb){var i=document.createElement('input');i.type='file';i.multiple=true;i.accept=accept;i.onchange=function(){if(i.files.length)cb([].slice.call(i.files))};i.click()}
A.invImport=function(){overlay('<h3>Εισαγωγή από Inventory</h3><p class="muted">Παίρνει αίθουσα, όροφο, υπολογιστές, διαδραστικό, κατάσταση ενημερώσεων, σημαντικά ευρήματα και προγράμματα. Τα λάπτοπ και οι εφεδρικοί (spare) παραλείπονται.</p><div class="btns"><button class="btn" data-a="invFiles">📂 Από αρχεία .info (επίλεξε πολλά μαζί)</button>'+(S.settings.cloudUrl?'<button class="btn" data-a="invCloud">☁ Από τον φάκελο Inventory στο Drive</button>':'')+'<button class="btn sec" data-a="ovClose">Άκυρο</button></div>')};
A.invFiles=function(){closeOverlay();pickFiles('*/*',function(fs){Promise.all(fs.map(readFileText)).then(function(ts){var recs=[];ts.forEach(function(t){recs=recs.concat(invParse(t))});var st=invImportRecs(recs,'file');overlay(invReport(st));render()})})};
function invCloud(quiet,all){if(!S.settings.cloudUrl)return Promise.resolve();if(!quiet)toast('☁ Ανάγνωση Inventory…',8000);
  return api('inventory',{since:all?'':(S.settings.invSince||'')}).then(function(j){var recs=[];(j.recs||[]).forEach(function(x){var r=invRec(x);if(r)recs.push(r)});var st=invImportRecs(recs,'cloud');S.settings.invSince=j.time||'';S.settings.invCheck=now();kvPut('state',S);
    if(!quiet)overlay(invReport(st));else if(st.matched)toast('🖥️ Inventory: ενημερώθηκαν '+st.matched+' ΗΥ',3500);if(st.matched)render();return st})
   .catch(function(e){if(!quiet)toast('Inventory: '+e.message,5000)})}
A.invCloud=function(){closeOverlay();invCloud(false,true)};

// ---------- ΤΥΠΟΣ ΣΥΣΤΗΜΑΤΟΣ / FIRMWARE iiyama / ΜΗΝΙΑΙΑ (v1.3) ----------
var SYST={iiyama:{n:'iiyama (ενσωματωμένος ΗΥ)',ic:'🖥️'},nuc_sharp:{n:'NUC + οθόνη Sharp',ic:'📺'},nuc_proj:{n:'NUC + projector',ic:'📽️'},other:{n:'Άλλο',ic:'🔧'}};
function sysOf(r){return (r&&r.sys)||{t:'',nuc:'',disp:'',proj:'',ok:false}}
function sysTxt(s){if(!s||!s.t)return '—';var p=[SYST[s.t].n];if(s.t==='iiyama'&&s.disp)p.push(s.disp);if(s.t!=='iiyama'&&s.nuc)p.push('NUC: '+s.nuc);if(s.t==='nuc_sharp'&&s.disp)p.push('Sharp: '+s.disp);if(s.t==='nuc_proj'&&s.proj)p.push('Projector: '+s.proj);if(s.t==='other'&&s.disp)p.push(s.disp);return p.join(' · ')}
function sysSame(a,b){a=a||{};b=b||{};return ['t','nuc','disp','proj'].every(function(k){return String(a[k]||'')===String(b[k]||'')})}
function sysGuess(r){var pcs=(r.inv&&r.inv.pcs)||[];if(!pcs.length)return null;var p=pcs.filter(function(x){return x.disp})[0]||pcs[0],d=(p.disp||'')+' '+(p.mons||[]).join(' '),m=p.model||'';
  var nuc=(/NUC[\w-]*/i.exec(m)||[''])[0],g={t:'',nuc:nuc,disp:'',proj:'',ok:false,src:'inventory'};
  var sh=[p.disp||''].concat(p.mons||[]).filter(function(x){return /sharp/i.test(x)})[0];
  if(/iiyama/i.test(p.disp||''))g.t='iiyama',g.disp=p.disp.replace(/^iiyama\s*/i,''),g.nuc='';else if(sh)g.t='nuc_sharp',g.disp=sh.replace(/^sharp\s*/i,'');else if(/epson|pj\b|projector|DP2VGA/i.test(d))g.t='nuc_proj',g.proj=/epson/i.test(d)?'EPSON':'';
  if(!g.t)return null;if(g.t!=='iiyama'&&!g.nuc&&m)g.nuc=m;return g}
function sysApplyGuess(r){if(r.sys&&r.sys.ok)return false;var g=sysGuess(r);if(!g||sysSame(r.sys,g))return false;r.sys=g;touch(r);return true}
function sysLog(r,old,nw,date,note){S.tasks.push(touch({id:uid('t'),roomId:r.id,type:'sys',date:date||now(),title:old&&old.t?sysTxt(old)+' → '+sysTxt(nw):'Καταγραφή: '+sysTxt(nw),details:note||'',programs:[],cons:[],photos:[]}))}
function sysSet(r,nw,date,note){var old=sysOf(r),wasOk=old.ok;nw.ok=true;delete nw.src;if(nw.t==='iiyama'){nw.nuc='';nw.proj=''}else if(nw.t==='nuc_sharp')nw.proj='';else if(nw.t==='nuc_proj')nw.disp='';if(wasOk&&sysSame(old,nw))return false;r.sys=nw;touch(r);sysLog(r,wasOk?old:null,nw,date,note);return true}
function sysForm(s,pre){pre=pre||'sy';var t=s.t||'';
  return '<div class="grid">'+Object.keys(SYST).map(function(k){return '<button class="tile'+(t===k?' st-ok':' st-na')+'" style="min-height:80px'+(t===k?';background:#e8f5ec':'')+'" data-a="sysT" data-x="'+k+'"><span class="ic">'+SYST[k].ic+'</span><span class="t" style="font-size:15px">'+SYST[k].n+'</span></button>'}).join('')+'</div>'+
   (t&&t!=='iiyama'?'<label class="f">Μοντέλο NUC</label><input class="in" id="'+pre+'nuc" value="'+esc(s.nuc||'')+'" placeholder="π.χ. NUC10i3FNH">':'')+
   (t==='iiyama'||t==='nuc_sharp'||t==='other'?'<label class="f">'+(t==='nuc_sharp'?'Μοντέλο Sharp':t==='iiyama'?'Μοντέλο iiyama':'Οθόνη / συσκευή')+'</label><input class="in" id="'+pre+'disp" value="'+esc(s.disp||'')+'" placeholder="'+(t==='nuc_sharp'?'π.χ. PN-65HC1':'π.χ. PLT7514U')+'">':'')+
   (t==='nuc_proj'?'<label class="f">Μοντέλο projector</label><input class="in" id="'+pre+'proj" value="'+esc(s.proj||'')+'" placeholder="π.χ. EPSON EB-695Wi">':'')}
function sysRead(s,pre){pre=pre||'sy';['nuc','disp','proj'].forEach(function(k){var e=$('#'+pre+k);if(e)s[k]=e.value.trim()});return s}
// έλεγχοι που εξαρτώνται από τον τύπο / μετρήσεις
var CK_ONLY={proj:'nuc_proj'},CK_MEAS={net:'Mbps',speed:'δευτ. εκκίνησης'};
function ckFor(r){var t=sysOf(r).t;return S.settings.checklist.filter(function(c){var o=c.only||CK_ONLY[c.k];return !o||!t||o===t})}
function ckHint(r,k){var pcs=(r.inv&&r.inv.pcs)||[],p=pcs.filter(function(x){return x.disp})[0]||pcs[0];if(!p)return '';
  if(k==='speed'&&p.boot)return 'Inventory: εκκίνηση ~'+Math.round(p.boot)+' δευτ.'+(p.ram?' · '+p.ram+' GB RAM':'');
  if(k==='net'&&p.net)return 'Inventory: '+p.net;return ''}
function itVal(i){return i.v?' ('+esc(i.v)+' '+(CK_MEAS[i.k]||'')+')':''}
// firmware iiyama
function fwRooms(){return roomsSorted(S.rooms.filter(function(r){return r.active&&sysOf(r).t==='iiyama'}))}
function fwState(r){var L=S.settings.fwLatest||'';if(!r.fw)return 'na';if(!L)return 'ok';return verCmp(r.fw.replace(/[^\d.]/g,'')||'0',L.replace(/[^\d.]/g,'')||'0')>=0||r.fw===L?'ok':'warn'}
V.fw=function(){var l=fwRooms(),L=S.settings.fwLatest||'',old=l.filter(function(r){return fwState(r)!=='ok'});
  var h='<div class="card"><div class="row"><div class="grow"><b>Τελευταία έκδοση firmware iiyama</b><div class="muted">'+(L?esc(L):'δεν έχει οριστεί')+'</div></div><button class="btn sm" data-a="fwLatest">✎ Ορισμός</button></div></div>'+
   '<p class="muted">'+l.length+' αίθουσες με iiyama · '+old.length+' χωρίς την τελευταία έκδοση ή χωρίς καταγραφή.</p>';
  h+=l.length?'<div class="list">'+l.map(function(r){var st=fwState(r);return '<div class="it"><span class="ic">'+(st==='ok'?'✅':st==='warn'?'⚠️':'❔')+'</span><div class="bd click" data-a="room" data-x="'+r.id+'"><div class="tt">'+esc(rlabel(r))+' <span class="muted">'+esc(sysOf(r).disp||'')+'</span></div><div class="ss">Firmware: '+(r.fw?esc(r.fw)+' · '+fd(r.fwDate):'δεν έχει καταγραφεί')+'</div></div><button class="btn sm" data-a="fwSet" data-x="'+r.id+'">✎</button></div>'}).join('')+'</div>':'<div class="empty">Καμία αίθουσα με τύπο «iiyama».</div>';
  return {title:'Firmware iiyama',html:h}};
A.fwLatest=function(){prompt2('Τελευταία έκδοση firmware iiyama',S.settings.fwLatest||'',function(v){S.settings.fwLatest=v.trim();S.settings.mt=now();save();render()})};
A.fwSet=function(e){var r=room(e.getAttribute('data-x'));prompt2('Firmware iiyama '+esc(r.code),r.fw||S.settings.fwLatest||'',function(v){v=v.trim();if(!v||v===r.fw)return;var o=r.fw;r.fw=v;r.fwDate=now();touch(r);
  S.tasks.push(touch({id:uid('t'),roomId:r.id,type:'upd',date:r.fwDate,title:'Firmware iiyama '+(o?o+' → ':'')+v,details:'',programs:[],cons:[],photos:[],fw:v}));save();toast('💾 Καταγράφηκε στο ιστορικό');render()})};

// ---------- v1.14: ΑΣΥΡΜΑΤΗ ΠΡΟΒΟΛΗ (mirroring) — στοιχεία οθόνης για τη σελίδα σύνδεσης ----------
// r.mir = {app,name,m,ip,air,ipad,andr,sn,note,raw,at}
var MAPP={e:'EShare / ESharePro',i:'iiShare',s:'iiyama Share',b:'Bytello Share / ScreenSharePro',n:'Καμία / άλλη'};
var MYN={y:'Ναι',n:'Όχι'},MTST={y:'Δουλεύει',n:'Δεν δουλεύει'};
function mirOf(r){return (r&&r.mir)||{}}
function mirMiss(r){var m=mirOf(r),o=[];if(!m.app)o.push('εφαρμογή');if(!m.name)o.push('όνομα');if(!m.m&&!mirModel(r))o.push('μοντέλο');return o}
function mirModel(r){var s=sysOf(r);return s.disp||r.iiyama||''}
function mirTxt(r){var m=mirOf(r);if(!m.at)return 'Δεν έχει καταγραφεί';var x=mirMiss(r);return [m.app?MAPP[m.app]:'',m.name,m.air==='y'?'AirPlay':m.air==='n'?'χωρίς AirPlay':''].filter(Boolean).join(' · ')+(x.length?' · λείπει: '+x.join(', '):'')}
// Οι κωδικοί WiFi που μπορεί να έχει το QR της οθόνης δεν αποθηκεύονται
function mirClean(t){t=String(t||'');if(/^WIFI:/i.test(t))return 'WIFI (δεν αποθηκεύεται)';return t.replace(/((?:password|passwd|passphrase|pass|pwd|psk|key|token)=)[^&#\s]*/gi,'$1***').slice(0,300)}
function mirParse(t){t=String(t||'').trim();var o={app:'',ip:'',raw:mirClean(t)};
  if(/hellogo|iishare|iiyama-dms/i.test(t))o.app='i';else if(/iiware-support|iiyama[\w.-]*share/i.test(t))o.app='s';else if(/bytello|screenshare|seewo/i.test(t))o.app='b';else if(/eshare\.|ee-share/i.test(t))o.app='e';
  var m=/[?&#\/](?:ip|i)=((?:\d{1,3}\.){3}\d{1,3})/i.exec(t)||/\b((?:\d{1,3}\.){3}\d{1,3})\b/.exec(t);if(m&&m[1].split('.').every(function(x){return +x<256}))o.ip=m[1];return o}
function mirRooms(){return roomsSorted(S.rooms.filter(function(r){return r.active&&!r.merged&&(sysOf(r).t==='iiyama'||mirOf(r).at)}))}
function mirChips(k,cur,o){return '<div class="chips">'+Object.keys(o).map(function(x){return '<button class="chip'+(cur===x?' on':'')+'" data-a="mirSet" data-x="'+k+'" data-y="'+x+'">'+o[x]+'</button>'}).join('')+'</div>'}
function mirRead(){var d=cur().a.d;['name','m','ip','sn','note'].forEach(function(k){var e=$('#mr_'+k);if(e)d[k]=e.value.trim()});return d}
V.mirEdit=function(a){var r=room(a.y);if(!r)return {html:'<div class="empty">Η αίθουσα δεν βρέθηκε.</div>'};
  if(!a.d){a.d=clone(mirOf(r));if(!a.d.m)a.d.m=mirModel(r)}var d=a.d;
  function f(k,l,ph,at){return '<label class="f" for="mr_'+k+'">'+l+'</label><input class="in" id="mr_'+k+'" value="'+esc(d[k]||'')+'" placeholder="'+esc(ph)+'" autocomplete="off"'+(at||'')+'>'}
  return {title:'Ασύρματη προβολή '+r.code,html:'<div class="card"><p class="muted">Στην οθόνη: βγες από τα Windows στο iiWare και άνοιξε την εφαρμογή ασύρματης προβολής.</p>'+
   '<button class="btn" data-a="mirScan" data-x="'+r.id+'">'+ico('qr')+' Σάρωση του QR που δείχνει η οθόνη</button>'+(d.raw?'<p class="muted" style="overflow-wrap:anywhere">QR: '+esc(d.raw)+'</p>':'')+'</div>'+
   '<div class="card"><label class="f">Ποια εφαρμογή γράφει η οθόνη;</label>'+mirChips('app',d.app,MAPP)+f('name','Όνομα οθόνης, όπως το δείχνει η εφαρμογή','π.χ. IIYAMA-12')+f('m','Μοντέλο (ετικέτα πίσω)','π.χ. TE6512MIS')+f('ip','IP της οθόνης (iiWare)','π.χ. 192.168.1.50',' inputmode="decimal"')+'</div>'+
   '<div class="card"><label class="f">Είναι ανοιχτό το AirPlay στις ρυθμίσεις της εφαρμογής;</label>'+mirChips('air',d.air,MYN)+'<label class="f">Δοκιμή με iPad</label>'+mirChips('ipad',d.ipad,MTST)+'<label class="f">Δοκιμή με Android</label>'+mirChips('andr',d.andr,MTST)+f('sn','Σειριακός αριθμός (προαιρετικό)','')+f('note','Σημείωση','')+'</div>'+
   '<div class="btns"><button class="btn ok" data-a="mirSave" data-x="'+r.id+'">'+ico('save')+' Αποθήκευση</button><button class="btn sec" data-a="back">Άκυρο</button></div>'}};
A.mirSet=function(e){var d=mirRead(),k=e.getAttribute('data-x'),v=e.getAttribute('data-y');d[k]=d[k]===v?'':v;render()};
A.mirScan=function(e){mirRead();var a=cur().a;qrScan('',function(t){
  if(/^CI1:|^CI:R:/.test(t)){toast('Αυτό είναι QR του Class Inspection, όχι της οθόνης',4000);return}
  var p=mirParse(t);a.d.raw=p.raw;if(p.app)a.d.app=p.app;if(p.ip)a.d.ip=p.ip;render();toast(p.app?'Αναγνωρίστηκε: '+MAPP[p.app]+(p.ip?' · '+p.ip:''):'Κρατήθηκε το QR. Διάλεξε εσύ την εφαρμογή.',4500)})};
A.mirSave=function(e){var r=room(e.getAttribute('data-x')),d=mirRead();if(!r)return;
  if(d.ip&&!/^(\d{1,3}\.){3}\d{1,3}$/.test(d.ip)){toast('Η IP δεν είναι σωστή, π.χ. 192.168.1.50');return}
  if(!d.app&&!d.name&&!d.raw){toast('Διάλεξε εφαρμογή ή γράψε το όνομα της οθόνης');return}
  var t=function(m){return [m.app?MAPP[m.app]:'',m.name].filter(Boolean).join(' · ')},o=t(mirOf(r)),n=t(d);d.at=now();r.mir=d;touch(r);
  if(n&&o!==n)S.tasks.push(touch({id:uid('t'),roomId:r.id,type:'sys',date:d.at,title:'Ασύρματη προβολή: '+(o?o+' → ':'')+n,details:'',programs:[],cons:[],photos:[]}));
  save();STACK.pop();render();toast('💾 Αποθηκεύτηκε'+(mirMiss(r).length?' · λείπει: '+mirMiss(r).join(', '):''),3500)};
V.mir=function(){var l=mirRooms(),done=l.filter(function(r){return mirOf(r).at&&!mirMiss(r).length}),rest=l.filter(function(r){return done.indexOf(r)<0});
  function row(r){return lrow('📺',rlabel(r),mirTxt(r),'nav','mirEdit',r.id,done.indexOf(r)<0?'warn':'')}
  return {title:'Ασύρματη προβολή',html:'<div class="card"><b>'+done.length+' από '+l.length+' οθόνες έτοιμες</b><p class="muted">Φαίνονται οι αίθουσες με τύπο συστήματος iiyama. Για άλλη αίθουσα: αίθουσα → «Ασύρματη προβολή».</p><button class="btn" data-a="mirExp">'+ico('save')+' Αρχείο για τα QR σύνδεσης</button></div>'+
   (rest.length?'<h2>Λείπουν στοιχεία</h2><div class="list">'+rest.map(row).join('')+'</div>':'')+(done.length?'<h2>Έτοιμες</h2><div class="list">'+done.map(row).join('')+'</div>':'')+(l.length?'':'<div class="empty">Δεν υπάρχει αίθουσα με οθόνη iiyama.</div>')}};
function mirExport(){return {app:'mirroring-othones',from:APP+' v'+VER,at:now(),list:mirRooms().filter(function(r){return mirOf(r).at}).map(function(r){var m=mirOf(r);return {p:true,a:rlabel(r),o:m.name||'',t:m.app||'',m:m.m||mirModel(r),ip:m.ip||'',air:m.air||'',ipad:m.ipad||'',andr:m.andr||'',raw:m.raw||'',note:m.note||''}})}}
A.mirExp=function(){var d=mirExport();if(!d.list.length){toast('Δεν έχει καταγραφεί καμία οθόνη ακόμη');return}saveFile('othones-mirroring_'+stamp()+'.json',JSON.stringify(d,null,1))};

A.sysT=function(e){var c=cur(),t=e.getAttribute('data-x');if(c.v==='visit'){syncVisitDraft();var d=c.a.draft;sysRead(d.sys);d.sys.t=t;d.sysEdit=true}else if(c.v==='sysEdit'){sysRead(c.a.s);c.a.s.t=t}render()};
A.sysChg=function(){syncVisitDraft();cur().a.draft.sysEdit=true;render()};
// μηνιαία αναφορά
function monthRange(m){var p=m.split('-'),y=+p[0],mo=+p[1],last=new Date(y,mo,0).getDate();return {from:m+'-01',to:m+'-'+pad(last)}}
var MONTHS=['Ιανουάριος','Φεβρουάριος','Μάρτιος','Απρίλιος','Μάιος','Ιούνιος','Ιούλιος','Αύγουστος','Σεπτέμβριος','Οκτώβριος','Νοέμβριος','Δεκέμβριος'];
function monthReport(d){var bl=function(r){return !d.b||(r&&r.b===d.b)},h='',ev=events(function(e){return inRange(e.date,d)&&bl(room(e.roomId))});
  var act=S.rooms.filter(function(r){return r.active&&bl(r)}),insp={};ev.forEach(function(e){if(e.k==='v'||e.k==='x')insp[e.roomId]=1});
  var vis=ev.filter(function(e){return e.k==='v'}).length,ext=ev.filter(function(e){return e.k==='x'}).length,tasks=ev.filter(function(e){return e.k==='t'&&e.o.type!=='chk'}),newI=ev.filter(function(e){return e.k==='i'}).length;
  var closed=S.issues.filter(function(i){if(i.status!=='closed'||!bl(room(i.roomId)))return false;var la=i.hist[i.hist.length-1];return la&&inRange(la.d,d)}).length,openI=S.issues.filter(function(i){return i.status!=='closed'&&bl(room(i.roomId))});
  h+='<h2>Σύνοψη μήνα</h2>'+tbl(['Επιθεωρήσεις','Έκτακτες επισκέψεις','Αίθουσες που ελέγχθηκαν','Εργασίες','Νέες φθορές','Φθορές που έκλεισαν','Ανοιχτές φθορές σήμερα'],[[vis,ext,Object.keys(insp).length+' / '+act.length,tasks.length,newI,closed,openI.length]]);
  var bt={};tasks.forEach(function(e){bt[e.o.type]=(bt[e.o.type]||0)+1});if(tasks.length)h+='<h2>Εργασίες ανά είδος</h2>'+tbl(['Είδος','Πλήθος'],Object.keys(bt).map(function(k){return [TT[k].ic+' '+TT[k].n,bt[k]]}));
  var fr=fwRooms().filter(bl);if(fr.length)h+='<h2>Firmware iiyama</h2>'+tbl(['Αίθουσα','Firmware','Κατάσταση'],fr.map(function(r){var s=fwState(r);return [esc(rlabel(r)),esc(r.fw||'—'),s==='ok'?'Τελευταία':s==='warn'?'Παλαιότερη (τελευταία: '+esc(S.settings.fwLatest)+')':'Χωρίς καταγραφή']}));
  var rows=consRows(d.from,d.to+'T23:59:59Z',d.b),tot={};rows.forEach(function(x){tot[x.n]=(tot[x.n]||0)+x.q});if(rows.length)h+='<h2>Μπαταρίες & ανταλλακτικά</h2>'+tbl(['Είδος','Ποσότητα'],Object.keys(tot).map(function(n){return [esc(n),tot[n]]}));
  if(openI.length)h+='<h2>Ανοιχτές φθορές</h2>'+tbl(['Από','Αίθουσα','Φθορά','Κατάσταση'],openI.map(function(i){return [fd(i.created),esc(rlabel(room(i.roomId))),esc(i.title)+(i.equip?' — '+esc(i.equip):''),IST[i.status].n]}));
  var rcm=recurring(function(x){return bl(room(x.roomId))});if(rcm.length)h+='<h2>Επαναλαμβανόμενες φθορές (12 μήνες)</h2><p style="font-size:11px;color:#555">Ίδια βλάβη 3 ή περισσότερες φορές στην ίδια αίθουσα: πιθανόν χρειάζεται αντικατάσταση αντί για νέα επισκευή.</p>'+tbl(['Αίθουσα','Βλάβη','Φορές','Ημερομηνίες'],rcm.map(function(g){return [esc(rlabel(room(g.roomId))),esc(g.label),g.n,g.dates.map(fd).join(', ')]}));
  var od=roomsSorted(overdue().filter(bl));if(od.length)h+='<h2>Αίθουσες για επιθεώρηση</h2>'+tbl(['Αίθουσα','Τελευταία επιθεώρηση'],od.map(function(r){var v=lastVisit(r.id);return [esc(rlabel(r)),v?fd(v.date)+' ('+daysSince(v.date)+' ημ.)':'Ποτέ']}));
  var ev2=ev.filter(function(e){return !(e.k==='t'&&e.o.type==='chk')});
  h+='<h2>Ανά αίθουσα</h2>'+tbl(['Αίθουσα','Επισκέψεις','Εργασίες','Νέες φθορές','Φθορές που έκλεισαν','Ανοιχτές σήμερα'],roomTotals(ev2,d,bl));
  if(!d.noDetail)h+='<h2>Αναλυτικά (ανά αίθουσα και ημέρα)</h2>'+tbl(['Ημ/νία','Αίθουσα','Είδος','Λεπτομέρειες'],grpRows(ev2,d,true));return h}
A.rQuick=function(e){syncRepDraft();var d=cur().a.d,k=e.getAttribute('data-x'),t=new Date(),f;if(k==='3')f=new Date(t.getFullYear(),t.getMonth()-2,1);else if(k==='y')f=new Date(t.getFullYear(),0,1);else f=new Date(t.getMonth()>=8?t.getFullYear():t.getFullYear()-1,8,1);
  d.from=lday(f.toISOString());d.to=lday(t.toISOString());render()};
A.rMonth=function(e){var t=new Date(),m=e.getAttribute('data-x')==='prev'?new Date(t.getFullYear(),t.getMonth()-1,1):t,k=m.getFullYear()+'-'+pad(m.getMonth()+1),rg=monthRange(k);go('report',{d:{type:'month',month:k,b:'',from:rg.from,to:rg.to,photos:false}})};
V.sysEdit=function(a){var r=room(a.y);if(!a.s)a.s=clone(sysOf(r));return {title:'Τύπος συστήματος '+r.code,html:'<div class="card"><p class="muted">Τρέχων: '+esc(sysTxt(sysOf(r)))+(sysOf(r).ok?'':' (από Inventory, δεν έχει επιβεβαιωθεί)')+'</p>'+sysForm(a.s)+'</div><div class="btns"><button class="btn ok" data-a="sysSave" data-x="'+r.id+'">💾 Αποθήκευση</button></div>'}};
A.sysSave=function(e){var c=cur(),r=room(e.getAttribute('data-x'));sysRead(c.a.s);if(!c.a.s.t){toast('Διάλεξε τύπο συστήματος');return}var ch=sysSet(r,clone(c.a.s),now(),'Από Εξοπλισμό');save();toast(ch?'💾 Καταγράφηκε στο ιστορικό':'Καμία αλλαγή');back()};

// ---------- ΕΡΓΑΣΤΗΡΙΑ (v1.3) ----------
var LABS=[['DlabA','D','Εργαστήριο Α Δημοτικού'],['DlabB','D','Εργαστήριο Β Δημοτικού'],['Glab','G','Εργαστήριο Γυμνασίου'],['Llab','L','Εργαστήριο Λυκείου']];
var LCK=[['net','Δίκτυο','Δίκτ.'],['kb','Πληκτρολόγιο','Πληκ.'],['mouse','Ποντίκι','Ποντ.'],['upd','Update','Upd'],['func','Λειτουργικότητα','Λειτ.']];
function labOfPc(pc){pc=String(pc||'').toUpperCase();if(/^DLABB|LABB$/.test(pc))return 'DlabB';if(/^DLABA|LABA$|^DLAB\d/.test(pc))return 'DlabA';if(/^GLAB/.test(pc))return 'Glab';if(/^LLAB/.test(pc))return 'Llab';return ''}
function isLab(r){return !!(r&&r.seats>0)}
function ensureLabs(st){var made=0;LABS.forEach(function(l){var ex=null;st.rooms.forEach(function(r){if(!ex&&r.lab===l[0])ex=r});if(!ex)st.rooms.forEach(function(r){if(!ex&&r.code.toUpperCase()===l[0].toUpperCase())ex=r});if(ex&&ex.merged)return;if(ex&&!ex.lab){ex.lab=l[0];touch(ex)}if(!ex){ex=newRoom(l[0],l[1],'');ex.id='rs-lab-'+l[0];ex.name=l[2];ex.pc='';ex.seats=30;ex.lab=l[0];st.rooms.push(ex);made++}else if(!ex.seats){ex.seats=30;touch(ex)}});return made}
function seatPcs(r){var m={};((r.inv&&r.inv.pcs)||[]).forEach(function(p){var n=parseInt(p.seat,10)||parseInt((/(\d+)$/.exec(p.pc)||[])[1],10);if(n&&n<=r.seats&&!m[n])m[n]=p.pc});return m}
function labSeatsDraft(r){var pm=seatPcs(r),a=[];for(var i=1;i<=r.seats;i++){var c={};LCK.forEach(function(k){c[k[0]]=''});a.push({n:i,pc:pm[i]||'',c:c,note:''})}return a}
function seatCell(i,k,s){return '<button class="sc '+(s||'')+'" data-a="seatC" data-x="'+i+'" data-y="'+k+'">'+(s?STI[s]:'·')+'</button>'}
var QNQ=['Όλα λειτουργούν κανονικά','Χρειάζεται καθαρισμός','Ενημερώθηκε ο εκπαιδευτικός','Θέλει επανέλεγχο'];
var SFQ=['Δεν ανάβει','Δεν ξεκινούν τα Windows','Χωρίς δίκτυο','Πολύ αργός','Λείπουν ενημερώσεις','Πληκτρολόγιο χαλασμένο','Ποντίκι χαλασμένο','Οθόνη χωρίς εικόνα','Λείπει πρόγραμμα','Λείπει καλώδιο','Σπασμένο κουτί','Φθορά/λείπει εξάρτημα'],
  SDQ=['Επανεκκίνηση','Ενημέρωση Windows','Εγκατάσταση προγράμματος','Αλλαγή πληκτρολογίου','Αλλαγή ποντικιού','Αλλαγή καλωδίου δικτύου','Καθαρισμός','Έλεγχος δίσκου','Χρειάζεται επισκευή'];
function pcLogHtml(pc){var l=pcLog(pc);if(!l.length)return '';return '<details style="margin-top:6px"><summary><b>📝 Παρατηρήσεις ελέγχων ('+l.length+')</b></summary>'+l.slice(0,10).map(function(x){return '<div style="margin:4px 0"><span class="muted">'+fd(x.d)+' · θέση '+x.s.n+'</span> <button class="btn sm sec" data-a="seatEdit" data-x="'+x.v.id+'|'+x.s.n+'">'+ico('edit')+' Επεξεργασία</button><br>'+esc(seatText(x.s))+'</div>'}).join('')+'</details>'}
function seatHas(s){return !!(s&&(s.found||s.done||s.note||(s.photos&&s.photos.length)))}
function seatText(s,sep){var a=[];if(s.found)a.push('Βρέθηκε: '+s.found);if(s.done)a.push('Έγινε: '+s.done);if(!a.length&&s.note)a.push(s.note);return a.join(sep||' · ')}
// v1.9: ιστορικό παρατηρήσεων ανά ΗΥ (από όλες τις επιθεωρήσεις εργαστηρίων)
function pcLog(pc,skip){pc=String(pc||'').toUpperCase();if(!pc)return [];var out=[];S.visits.forEach(function(v){if(v.id===skip||!v.seats)return;v.seats.forEach(function(x){if(seatHas(x)&&String(x.pc||'').toUpperCase()===pc)out.push({d:v.date,v:v,s:x})})});return out.sort(function(a,b){return a.d<b.d?1:-1})}
function seatPanel(d,s,i){var prev=s.pc?pcLog(s.pc,d.id)[0]:null;
  function chips(l,k){return '<div class="chips" style="margin:4px 0">'+l.map(function(t){return '<button class="chip" data-a="seatChip" data-x="'+i+'" data-y="'+k+'" data-z="'+esc(t)+'">'+esc(t)+'</button>'}).join('')+'<button class="chip" style="border-style:dashed" data-a="qStar" data-x="'+i+'" data-y="'+k+'" title="Κράτα ό,τι έγραψα ως γρήγορη παρατήρηση">⭐ Κράτα ό,τι έγραψα</button></div>'}
  return '<tr class="seatp" id="seatp'+i+'"><td colspan="'+(LCK.length+2)+'" style="text-align:left;background:#fbf7ef">'+
   '<div class="row" style="gap:8px;align-items:flex-end"><div class="grow"><label class="f">Υπολογιστής θέσης '+s.n+'</label><input class="in" data-sp="'+i+'" value="'+esc(s.pc||'')+'" placeholder="όνομα ΗΥ, π.χ. DLABA05"></div><button class="btn sm sec" data-a="seatOpen" data-x="'+i+'">✓ Κλείσιμο</button></div>'+
   (prev?'<div class="lock" style="margin-top:8px"><b>Τελευταία φορά ('+fd(prev.d)+'):</b> '+esc(seatText(prev.s))+'</div>':'')+
   '<label class="f">Τι βρήκα</label><textarea class="in" data-sf="'+i+'" style="min-height:64px">'+esc(s.found||'')+'</textarea>'+chips(S.settings.qf||SFQ,'f')+
   '<label class="f">Τι έκανα</label><textarea class="in" data-sd="'+i+'" style="min-height:64px">'+esc(s.done||'')+'</textarea>'+chips(S.settings.qd||SDQ,'d')+
   '<label class="f">📷 Φωτογραφίες '+esc(s.pc||'θέσης '+s.n)+' <span class="muted">(στάμπα: ΗΥ, θέση, αίθουσα, ημερομηνία)</span></label><div class="photos" id="phs-s'+i+'">'+(s.photos||[]).map(function(id){return phThumb(id,true)}).join('')+'</div><div class="row"><button class="btn sec" data-a="photo" data-x="seat" data-y="'+i+'">📷 Φωτογραφία ΗΥ</button><button class="btn sec" data-a="seatAlbum" data-y="'+i+'">🗂️ Από το άλμπουμ</button><button class="btn sec" data-a="photoFile" data-x="seat" data-y="'+i+'">🖼️ Από αρχείο</button></div></td></tr>'}
function labEditor(d){return '<div class="card"><div class="row" style="justify-content:space-between"><b>Θέσεις ΗΥ ('+d.seats.length+')</b><div class="row" style="gap:6px"><button class="btn sm sec" data-a="seatAll">✓ Όλες εντάξει</button></div></div><p class="muted">Πάτα ένα κελί για ✓ → ⚠ → ✗ → –. Πάτα τον τίτλο στήλης για όλη τη στήλη ✓. Πάτα τη θέση ή το 📝 για να γράψεις τι βρήκες και τι έκανες σε αυτόν τον υπολογιστή.</p>'+
  '<div class="seatwrap"><table class="seats"><thead><tr><th>Θέση</th>'+LCK.map(function(k){return '<th data-a="seatCol" data-x="'+k[0]+'" title="'+k[1]+'"><span class="lf">'+k[1]+'</span><span class="ls">'+k[2]+'</span></th>'}).join('')+'<th><span class="lf">Παρατηρήσεις</span><span class="ls">📝</span></th></tr></thead><tbody>'+
  d.seats.map(function(s,i){if(d.only!=null&&s.n!==d.only)return '';var op=d.openSeat===i,t=seatText(s);return '<tr id="seat'+i+'"'+(op?' style="background:#fbf7ef"':'')+'><td data-a="seatOpen" data-x="'+i+'" style="cursor:pointer"><b>'+s.n+'</b>'+(s.pc?'<br><span class="muted">'+esc(s.pc)+'</span>':'')+'</td>'+LCK.map(function(k){return '<td data-l="'+k[2]+'">'+seatCell(i,k[0],s.c[k[0]]).replace('<button ','<button title="'+k[1]+' · θέση '+s.n+'" ')+'</td>'}).join('')+
   '<td class="obc"><button class="btn sm '+(t?'':'sec')+'" data-a="seatOpen" data-x="'+i+'">📝<span class="obt"> '+(t?esc(t.length>60?t.slice(0,60)+'…':t):'Παρατήρηση')+'</span></button></td></tr>'+(op?seatPanel(d,s,i):'')+(d.only==null&&(i+1)%10===0&&i+1<d.seats.length?'<tr class="rh"><th>Θέση</th>'+LCK.map(function(k){return '<th><span class="lf">'+k[1]+'</span><span class="ls">'+k[2]+'</span></th>'}).join('')+'<th><span class="lf">Παρατηρήσεις</span><span class="ls">📝</span></th></tr>':'')}).join('')+'</tbody></table></div></div>'}
A.seatOpen=function(e){syncVisitDraft();var d=cur().a.draft,i=+e.getAttribute('data-x');d.openSeat=d.openSeat===i?-1:i;render();var el=$('#seat'+i);if(el&&el.scrollIntoView)el.scrollIntoView({block:'start'});if(d.openSeat===i){var f=$('[data-sf="'+i+'"]');if(f&&!f.value)try{f.focus()}catch(x){}}};
A.seatChip=function(e){syncVisitDraft();var d=cur().a.draft,i=+e.getAttribute('data-x'),k=e.getAttribute('data-y')==='f'?'found':'done',t=e.getAttribute('data-z'),s=d.seats[i],cv=s[k]||'';
  if(cv.split(/,\s*/).indexOf(t)<0)s[k]=cv?cv.replace(/[\s,.]+$/,'')+', '+t:t;render();var el=$('#seat'+i);if(el&&el.scrollIntoView)el.scrollIntoView({block:'start'})};
function seatProblems(v){var out=[];(v.seats||[]).forEach(function(s){LCK.forEach(function(k){var st=s.c[k[0]];if(st==='bad'||st==='warn')out.push({s:s,k:k,st:st})})});return out}
function seatSummary(v){if(!v.seats||!v.seats.length)return '';var chk=v.seats.filter(function(s){return LCK.some(function(k){return s.c[k[0]]})||seatHas(s)}).length,pr=seatProblems(v),nt=v.seats.filter(seatHas);
  return 'Θέσεις: '+chk+'/'+v.seats.length+' ελέγχθηκαν'+(pr.length?' · '+pr.map(function(p){return STI[p.st]+' Θ'+p.s.n+' '+p.k[1]}).join(', '):' · όλες εντάξει')+
   (nt.length?nt.map(function(s){return '<br>📝 Θ'+s.n+(s.pc?' '+esc(s.pc):'')+': '+esc(seatText(s))}).join(''):'')}
A.seatC=function(e){syncVisitDraft();var d=cur().a.draft,i=+e.getAttribute('data-x'),k=e.getAttribute('data-y'),o=['','ok','warn','bad','na'],c=d.seats[i].c,n=o[(o.indexOf(c[k]||'')+1)%o.length];c[k]=n;e.className='sc '+n;e.textContent=n?STI[n]:'·'};
// ⭐: ό,τι γράφτηκε (κομμάτια με κόμμα) μπαίνει μόνιμα στις γρήγορες παρατηρήσεις (συγχρονίζονται)
function qAdd(k,txt){var l=S.settings[k]=S.settings[k]||[],n=0;String(txt||'').split(/\s*[,\n]\s*/).map(function(x){return x.replace(/[\s.;]+$/,'').trim()}).filter(function(x){return x&&x.length<=80}).forEach(function(x){if(!l.some(function(y){return y.toLowerCase()===x.toLowerCase()})){l.unshift(x);n++}});if(n){S.settings.mt=now();save(true)}return n}
A.qStar=function(e){syncVisitDraft();var i=+e.getAttribute('data-x'),y=e.getAttribute('data-y'),d=cur().a.draft,txt=y==='n'?d.notes:(d.seats[i]||{})[y==='f'?'found':'done'];
  if(!String(txt||'').trim()){toast('Γράψε πρώτα την παρατήρηση στο πλαίσιο και μετά πάτα ⭐');return}var n=qAdd({f:'qf',d:'qd',n:'qn'}[y],txt);toast(n?'⭐ Προστέθηκε στις γρήγορες παρατηρήσεις':'Υπάρχει ήδη στις γρήγορες παρατηρήσεις');render()};
A.vnChip=function(e){syncVisitDraft();var d=cur().a.draft,t=e.getAttribute('data-z'),cv=d.notes||'';if(cv.split(/,\s*/).indexOf(t)<0)d.notes=cv?cv.replace(/[\s,.]+$/,'')+', '+t:t;vdKeep(d);render()};
A.seatAll=function(){syncVisitDraft();cur().a.draft.seats.forEach(function(s){LCK.forEach(function(k){if(!s.c[k[0]])s.c[k[0]]='ok'})});render()};
A.seatCol=function(e){syncVisitDraft();var k=e.getAttribute('data-x');cur().a.draft.seats.forEach(function(s){if(!s.c[k])s.c[k]='ok'});render()};

// ---------- ΕΙΚΟΝΙΔΙΑ (SVG γραμμής, ενιαίο στυλ) ----------
var LOGO='__LOGO__';
var ICP={
 back:'<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 home:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
 qr:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
 alert:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
 tool:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
 list:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 refresh:'<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4.5L20 16"/><path d="M20 20v-4h-4"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 battery:'<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2"/><path d="M6 10v4M10 10v4"/>',
 monitor:'<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
 chip:'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
 image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>',
 file:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h6"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
 flask:'<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M7 15h10"/>',
 school:'<path d="M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
 camera:'<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
 bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
 layers:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
 disc:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
 cloud:'<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/>',
 save:'<path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/>',
 upload:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
 checklist:'<path d="M4 6l2 2 3-3M4 13l2 2 3-3M4 20l2-1"/><path d="M12 7h8M12 14h8M12 20h8"/>',
 edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
 wrench2:'<path d="M3 21l7-7M14 3l7 7-4 1-3 3-1 4-7-7 4-1 3-3z"/>',
 swap:'<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
 robot:'<rect x="5" y="8" width="14" height="11" rx="2"/><path d="M12 4v4M9 13v.01M15 13v.01M9 16h6"/>',
 projector:'<rect x="2" y="8" width="20" height="10" rx="2"/><circle cx="15" cy="13" r="3"/><path d="M6 12h3"/>',
 tv:'<rect x="2" y="5" width="20" height="13" rx="2"/><path d="M8 21h8"/>',
 dot:'<circle cx="12" cy="12" r="5"/>'};
var EMAP={'🏠':'home','▣':'qr','🔴':'alert','☰':'menu','🔍':'search','🧰':'tool','📋':'list','⏰':'clock','🔄':'refresh','🗓️':'cal','📅':'cal','🔋':'battery','🖥️':'monitor','📟':'chip','🖼️':'image','📄':'file','⚙️':'gear','🧪':'flask','🏫':'school','📷':'camera','✅':'check','⚡':'bolt','🧩':'layers','💿':'disc','ℹ️':'info','☁️':'cloud','💾':'save','⬆️':'upload','☑️':'checklist','🛠️':'wrench2','🔁':'swap','🤖':'robot','📽️':'projector','📺':'tv','🔧':'tool','🏢':'school','✏️':'edit','📲':'qr'};
function ico(n,cls){var p=ICP[n]||ICP[EMAP[n]];if(!p)return n;return '<svg class="ico'+(cls?' '+cls:'')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'}
function bldBadge(b){return '<span class="bb b'+b+'">'+({N:'Ν',D:'Δ',G:'Γ',L:'Λ',X:'•'}[b])+'</span>'}

// ---------- v1.4: ΔΟΥΛΕΙΑ ΗΜΕΡΑΣ / ΚΤΙΡΙΑ → ΟΡΟΦΟΙ → ΑΙΘΟΥΣΕΣ ----------
var MODES={visit:{n:'Επιθεώρηση',ic:'🔍'},task:{n:'Εργασία',ic:'🧰'},issue:{n:'Φθορές',ic:'🔴'},fw:{n:'Firmware iiyama',ic:'📟'},view:{n:'Προβολή',ic:'📋'}};
var FLORD=['Υπόγειο','Ισόγειο','1ος','2ος','3ος','4ος'];
var FLB={G:['Υπόγειο','Ισόγειο','1ος','2ος']};function bFloors(b){return FLB[b]||['Υπόγειο','Ισόγειο','1ος']}
function flLbl(x){return !x||x==='—'?'Χωρίς όροφο':/^\d+ος$/.test(x)?x+' όροφος':x}
function flIdx(f){var i=FLORD.indexOf(f);return i<0?99:i}
function cmpFloor(a,b){return flIdx(a)-flIdx(b)||cmpStr(a,b)}
var WK=null;function wk(){if(!WK){try{WK=JSON.parse(localStorage.getItem('ci_work')||'{}')}catch(e){WK={}}WK.m=WK.m||'visit';WK.tt=WK.tt||'upd';WK.fl=WK.fl||{}}return WK}
function wkSave(){try{localStorage.setItem('ci_work',JSON.stringify(WK))}catch(e){}}
function isToday(iso){return iso&&dayKey(iso)===dayKey(now())}
function doneToday(r){return S.visits.some(function(v){return v.roomId===r.id&&!v.open&&isToday(v.date)})||S.tasks.some(function(t){return t.roomId===r.id&&isToday(t.date)})||S.issues.some(function(i){return i.roomId===r.id&&(isToday(i.created)||i.hist.some(function(h){return isToday(h.d)}))})}
function modeOk(r){return true}
function floorRooms(b,f){return roomsSorted(S.rooms.filter(function(r){return r.b===b&&r.active&&(r.floor||'—')===f}))}
function modeLabel(){var m=wk().m;return MODES[m].n+(m==='task'?': '+TT[wk().tt].n:'')}
function modeBar(){var c=cur(),t=modeLabel(),b=wk().b,f=b&&wk().fl[b];if(c.v==='bld'||(['visit','taskNew','issueNew'].indexOf(c.v)>=0&&wk().from)){if(b)t+=' · '+BLD[b].n+(f?' · '+f:'')}
  return '<div id="mbar">'+ico(MODES[wk().m].ic)+'<span class="grow">'+esc(t)+'</span><button class="btn sm sec" data-a="modePick">Αλλαγή</button></div>'}
function modeChips(){return '<div class="card"><b>Τι θα κάνω σήμερα;</b><div class="chips" style="margin-top:8px">'+Object.keys(MODES).map(function(k){return '<button class="chip'+(wk().m===k?' on':'')+'" data-a="modeSet" data-x="'+k+'">'+ico(MODES[k].ic)+' '+MODES[k].n+'</button>'}).join('')+'</div>'+
  (wk().m==='task'?'<div class="chips" style="margin-top:8px">'+Object.keys(TT).filter(function(k){return k!=='chk'&&k!=='sys'&&k!=='pcq'}).map(function(k){return '<button class="chip'+(wk().tt===k?' on':'')+'" data-a="modeTT" data-x="'+k+'">'+ico(TT[k].ic)+' '+TT[k].n+'</button>'}).join('')+'</div>':'')+'</div>'}
A.modeSet=function(e){wk().m=e.getAttribute('data-x');wkSave();closeOverlay();render()};
A.modeTT=function(e){wk().tt=e.getAttribute('data-x');wkSave();closeOverlay();render()};
A.modePick=function(){overlay(modeChips().replace('class="card"','')+'<div class="btns"><button class="btn sec" data-a="ovClose">OK</button></div>')};
function bldTile(b){var rs=S.rooms.filter(function(r){return r.b===b&&r.active});if(!rs.length)return '';var bad=rs.filter(function(r){return roomState(r)==='bad'}).length,w=rs.filter(function(r){var s=roomState(r);return s==='warn'||s==='na'}).length,dn=rs.filter(doneToday).length;
  return '<button class="tile b-'+b+' '+(bad?'st-bad':w?'st-warn':'st-ok')+'" style="min-height:150px" data-a="bldGo" data-x="'+b+'"><span class="ic">'+bldBadge(b)+'</span><span class="n">'+rs.length+'</span><span><span class="t" style="font-size:22px">'+BLD[b].n+'</span><br><span class="s">'+(bad?ico('alert','sm')+' '+bad+' με φθορά · ':'')+(w?ico('clock','sm')+' '+w+' για έλεγχο':'')+(!bad&&!w?'Όλα εντάξει':'')+(dn?' · ✓ '+dn+' σήμερα':'')+'</span></span></button>'}
V.home=function(){
  var od=overdue().length,oi=openIssues().length,upd=S.rooms.filter(function(r){var p=pcStatusFor(r);return r.active&&p&&p.updates&&p.updates.length}).length;
  var h='<div class="row hsr"><button class="btn sec grow" data-a="nav" data-x="roomsAll">🔎 Αναζήτηση αίθουσας</button><button class="btn sec" data-a="scan">▣ QR</button></div>'+(function(){var n=openVisits().length;return '<button class="btn '+(n?'warn':'sec')+' wide" style="margin-bottom:10px" data-a="nav" data-x="openList">📅 Επισκέψεις σε εξέλιξη ('+n+')'+(n?' · ▶ Συνέχεια':'')+'</button>'})()+'<div class="kpi k3">'+kpi('⏰',od,'Καθυστερημένες','overdue',od?'st-warn':'st-ok')+kpi('🔴',oi,'Ανοιχτές φθορές','issues',oi?'st-bad':'st-ok')+kpi('🔄',upd,'Με ενημερώσεις','updates',upd?'st-warn':'st-ok')+'</div>'+
   (function(){var n=remItems().length;return n?'<div class="row" style="margin:6px 0"><button class="btn sm sec" data-a="remShow">🔔 Υπενθυμίσεις ('+n+')</button></div>':''})()+vdHome()+'<div class="grid big">'+BORD.map(bldTile).join('')+'</div><p class="muted" style="text-align:center;margin-top:24px">'+APP+' v'+VER+' · © 2026 Nikos Koukounas</p>';
  return {title:APP,html:h}};
A.bldGo=function(e){var b=e.getAttribute('data-x');wk().b=b;wkSave();go('bld',{b:b})};
V.bld=function(a){var b=a.b,fl=bFloors(b).concat(floorsOf(b)).filter(function(x,i,ar){return ar.indexOf(x)===i}).sort(cmpFloor);var f=wk().fl[b];if(fl.indexOf(f)<0)f=fl[0];wk().b=b;wk().fl[b]=f;wkSave();
  var h='<div class="tabs">'+fl.map(function(x){var rs=floorRooms(b,x),dn=rs.filter(doneToday).length;return '<button class="tab'+(x===f?' on':'')+'" data-a="flGo" data-x="'+esc(x)+'">'+esc(flLbl(x))+' <small>'+(dn?dn+'/':'')+rs.length+'</small></button>'}).join('')+'</div>';
  var rs=f?floorRooms(b,f):[];h+=rs.length?'<div class="grid">'+rs.map(workTile).join('')+'</div>':'<div class="empty">Δεν υπάρχουν αίθουσες.</div>';
  h+='<div class="btns"><button class="btn sec" data-a="roomAdd" data-x="'+b+'" data-y="'+esc(f==='—'?'':f||'')+'">'+ico('plus')+' Νέα αίθουσα'+(f&&f!=='—'?' ('+esc(flLbl(f))+')':'')+'</button></div>';
  return {title:BLD[b].n,html:h}};
A.flGo=function(e){var b=cur().a.b;wk().fl[b]=e.getAttribute('data-x');wkSave();render()};
function workTile(r){var st=roomState(r),v=lastVisit(r.id),d=v?daysSince(v.date):null,oi=openIssues(r.id).length,dn=doneToday(r),ov=ovGet(r.id);
  var sub=(ov?'📅 επίσκεψη σε εξέλιξη':v?(d<1?'Έλεγχος σήμερα':d==1?'Έλεγχος χθες':'Έλεγχος πριν '+d+' ημ.'):'Χωρίς επιθεώρηση')+(oi?' · '+oi+' φθορ.':'');
  return '<button class="tile st-'+st+(dn?' done':'')+'" data-a="room" data-x="'+r.id+'"><span class="ic">'+(dn?ico('check','c-ok'):'<span class="sd '+st+'"></span>')+'</span><span><span class="t">'+(isLab(r)?ico('flask','sm'):'')+esc(r.code)+'</span>'+(r.name?'<br><span class="s">'+esc(r.name)+'</span>':'')+'<br><span class="s">'+esc(sub)+'</span></span></button>'}
function modeAction(r,from){var m=wk().m;wk().from=from||'';
  if(m==='view')return go('room',{id:r.id});
  if(!modeOk(r)){toast('Η '+r.code+' δεν έχει iiyama');return}
  if(m==='visit')return go('visit',{rid:r.id,kind:'routine'});
  if(m==='task')return go('taskNew',{rid:r.id,type:wk().tt});
  if(m==='issue')return openIssues(r.id).length?go('issues',{rid:r.id}):go('issueNew',{rid:r.id});
  if(m==='fw'){A.fwSet({getAttribute:function(){return r.id}});return}}
A.work=function(e){modeAction(room(e.getAttribute('data-x')),'bld')};
// μετά την αποθήκευση: επόμενη αίθουσα στον ίδιο όροφο
function nextRoom(r){var l=floorRooms(r.b,r.floor||'—').filter(modeOk),i=l.indexOf(r);for(var k=1;k<=l.length;k++){var x=l[(i+k)%l.length];if(x!==r&&!doneToday(x))return x}return null}
function afterSave(rid,msg,noPop){if(!noPop)STACK.pop();var r=room(rid),fromBld=STACK.some(function(x){return x.v==='bld'});wk().from='';render();if(!r||!fromBld||!wk().act)return;var n=nextRoom(r);
  overlay('<h3>'+ico('check','c-ok')+' '+esc(msg||'Αποθηκεύτηκε')+' · '+esc(r.code)+'</h3>'+(n?'<p class="muted">Επόμενη αίθουσα στον όροφο '+esc(r.floor||'—')+'</p><div class="btns"><button class="btn ok" data-a="nextGo" data-x="'+n.id+'">Επόμενη: '+esc(n.code)+'</button><button class="btn sec" data-a="ovClose">Πίσω στον όροφο</button></div>':'<p>Ολοκληρώθηκαν όλες οι αίθουσες του ορόφου για σήμερα. 👍</p><div class="btns"><button class="btn" data-a="ovClose">OK</button></div>'))}
A.nextGo=function(e){closeOverlay();var r=room(e.getAttribute('data-x')),k=wk().act;if(!r)return;if(cur().v==='room')STACK.pop();STACK.push({v:'room',a:{id:r.id}});
  if(k==='visit')go('visit',{rid:r.id,kind:'routine'});else if(k==='task')go('taskNew',{rid:r.id,type:wk().tt});else if(k==='issue')go('issueNew',{rid:r.id});else render()};
// περισσότερα
V.more=function(){var nf=invRooms().length;return {title:'Περισσότερα',html:'<div class="list">'+
   lrow('🏫','Αίθουσες','Αναζήτηση, εργαστήρια, firmware, νέα αίθουσα, QR πόρτας','nav','roomsAll')+
   lrow('🧰','Μαζική εργασία','Ίδια εργασία σε πολλές αίθουσες μαζί','taskMass','')+
   lrow('📅','Επισκέψεις σε εξέλιξη',(function(n){return n?n+' προσωρινά αποθηκευμένες · συνέχεια':'Καμία'})(openVisits().length),'nav','openList','',openVisits().length?'warn':'')+
   lrow('🗓️','Ημερολόγιο','Όλες οι καταγραφές και οι φωτογραφίες','nav','log')+
   lrow('🖥️','Ευρήματα Inventory',nf?nf+' αίθουσες με σημαντικά ευρήματα':'Κανένα σημαντικό εύρημα','nav','invFind','',nf?'warn':'')+
   lrow('⚙️','Ρυθμίσεις','Λίστες, cloud, εισαγωγές, αντίγραφα','nav','settings')+'</div>'}};
A.taskMass=function(){wk().act='';go('taskNew',{})};
function bottomBar(){var oi=openIssues().length,v=cur().v;function b(ic,t,act,on,badge){return '<button class="'+(on?'on':'')+'" data-a="'+act+'">'+'<span class="bi">'+ico(ic)+(badge?'<i>'+badge+'</i>':'')+'</span><span>'+t+'</span></button>'}
  return b('🏠','Αρχική','bbHome',v==='home'||v==='bld')+b('🔴','Φθορές','bbIssues',v==='issues'||v==='issue',oi||'')+b('📄','Αναφορές','bbRep',v==='reports'||v==='report')+b('☰','Περισσότερα','bbMore',v==='more')}
A.bbHome=function(){home()};A.bbIssues=function(){STACK=[{v:'home',a:{}},{v:'issues',a:{}}];render()};A.bbRep=function(){STACK=[{v:'home',a:{}},{v:'reports',a:{}}];render()};A.bbMore=function(){STACK=[{v:'home',a:{}},{v:'more',a:{}}];render()};

// ---------- v1.7: στοιχεία ΗΥ από QR (MyTools v3.2 «QR για Class Inspection») ----------
var B45='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:',PCQ_ISS=/^(Συσκευές με πρόβλημα|Σφάλματα δίσκου|Λίγος ελεύθερος χώρος|Διαδραστική οθόνη χωρίς λειτουργία αφής|Εκκρεμεί επανεκκίνηση)/;
function b45dec(s){var out=[],bad=function(){throw new Error('Μη έγκυρα δεδομένα QR')};for(var i=0;i<s.length;i+=3){var c=s.substr(i,3),a=B45.indexOf(c.charAt(0)),b=B45.indexOf(c.charAt(1)),n;if(a<0||b<0)bad();
  if(c.length===3){var e=B45.indexOf(c.charAt(2));n=a+b*45+e*2025;if(e<0||n>65535)bad();out.push(n>>8,n&255)}else{n=a+b*45;if(n>255)bad();out.push(n)}}return new Uint8Array(out)}
function inflateZ(u8){if(!window.DecompressionStream)return Promise.reject(new Error('Η συσκευή δεν υποστηρίζει αποσυμπίεση — ενημέρωσε το «Android System WebView» από το Play Store'));
  var ds=new DecompressionStream('deflate'),w=ds.writable.getWriter();w.write(u8);w.close();return new Response(ds.readable).text()}
var pcqParts=null;
function pcqFeed(txt){var m=/^CI1:([A-Z0-9]{4}):(\d+):(\d+):([\s\S]*)$/.exec(txt);if(!m)return null;if(!pcqParts||pcqParts.id!==m[1])pcqParts={id:m[1],n:+m[3],p:{}};pcqParts.p[m[2]]=m[4];
  var got=Object.keys(pcqParts.p).length,miss=[];for(var i=1;i<=pcqParts.n;i++)if(pcqParts.p[i]==null)miss.push(i);return {got:got,n:pcqParts.n,done:got>=pcqParts.n,miss:miss}}
function pcqDecode(parts){var s='';for(var i=1;i<=parts.n;i++){if(parts.p[i]==null)return Promise.reject(new Error('Λείπει το QR '+i));s+=parts.p[i]}
  return inflateZ(b45dec(s)).then(function(t){var d=JSON.parse(t);if(!d||!d.pc)throw new Error('Άγνωστη μορφή δεδομένων');return d})}
function pcqGuessRoom(d){var r=pcHome(d.pc);if(r)return r;if(d.loc&&d.loc.r){var o={room:invRoomCode(d.loc.r,normB(d.loc.b||'',''),d.loc.s)};invFixLoc(o,d.pc);if(roomByCode(o.room))return roomByCode(o.room)}var lb=labOfPc(d.pc);if(lb&&roomByCode(lb))return roomByCode(lb);return roomByCode(latinCode(d.pc))||roomByCode(d.pc)||null}
function pcqOld(r,pc){var o=null;(r&&r.inv&&r.inv.pcs||[]).forEach(function(p){if(p.pc.toUpperCase()===String(pc).toUpperCase())o=p});if(!o){var h=pcHome(pc);(h&&h.inv&&h.inv.pcs||[]).forEach(function(p){if(p.pc.toUpperCase()===String(pc).toUpperCase())o=p})}return o}
function pcqMonTxt(m){return [m.man,m.mod].filter(Boolean).join(' ')+(m.in?' '+m.in+'″':'')}
function pcqRec(d,r,old){old=old||{};var mons=(d.mon||[]).map(pcqMonTxt),dm=(d.mon||[]).filter(function(m){return m.int})[0];
  var inv=/^Inventory/i.test(d.src||''),iss=(old.issues||[]).filter(function(i){return !inv&&!PCQ_ISS.test(i.t)}).concat((d.is||[]).map(function(i){return {l:i.l||1,t:String(i.t||'')}}));
  var sn={};iss=iss.filter(function(i){var k=String(i.t).toLowerCase();if(sn[k])return false;sn[k]=1;return true});
  return {pc:d.pc,lap:false,b:'',floor:'',room:r.code,roomRaw:'',seat:old.seat||'',note:old.note||'',spare:false,date:d.t||now(),
    model:(d.sys?[d.sys.man,d.sys.mod].filter(Boolean).join(' '):'')||old.model||'',cpu:d.cpu||old.cpu||'',ram:d.ram||old.ram||'',
    os:(d.os?[d.os.cap,d.os.dv].filter(Boolean).join(' '):'')||old.os||'',win11:d.w11||old.win11||'',disp:dm?pcqMonTxt(dm):(old.disp||''),mons:mons.length?mons:(old.mons||[]),
    touch:d.tch!=null?d.tch>0:(old.touch==null?null:old.touch),upd:d.upd?{kb:d.upd.kb||'',date:d.upd.d||'',reboot:!!d.upd.rb}:(old.upd||null),boot:d.boot||old.boot||null,
    net:d.net?('gateway '+(d.net.gw||'—')+' · internet '+(d.net.dns||'—')+(d.net.mbps?' · '+d.net.mbps+' Mbps':'')):(old.net||''),rd:rdNorm(d.rd)||old.rd||'',ip:pcqIp(d)||old.ip||'',ipOld:ipPrev(pcqIp(d),old),ipAt:ipWhen(pcqIp(d),old,d.t),vy:d.vy||old.vy||null,issues:iss,progs:(d.sw||[]).filter(function(p){return p.n&&!PNOISE.test(p.n)}).map(function(p){return {name:p.n,ver:p.v||''}})}}
function pcqDiff(d,old){var ch=[];if(!old)return ['Πρώτη καταγραφή αυτού του ΗΥ'];var os=d.os?[d.os.cap,d.os.dv].filter(Boolean).join(' '):'';
  if(os&&old.os&&os!==old.os)ch.push('Windows: '+old.os+' → '+os);if(d.upd&&d.upd.kb&&old.upd&&old.upd.kb!==d.upd.kb)ch.push('Τελευταία ενημέρωση: '+(old.upd.kb||'—')+' → '+d.upd.kb);
  if(rdNorm(d.rd)&&old.rd&&rdNorm(d.rd)!==old.rd)ch.push('RustDesk ID: '+rdFmt(old.rd)+' → '+rdFmt(d.rd));
  if(pcqIp(d)&&old.ip&&pcqIp(d)!==old.ip)ch.push('IP: '+old.ip+' → '+pcqIp(d));else if(pcqIp(d)&&!old.ip)ch.push('IP: '+pcqIp(d)+' (πρώτη φορά)');
  if(d.vy&&!old.vy)ch.push('Βρέθηκε Veyon '+(d.vy.v||''));else if(!d.vy&&old.vy&&d.src&&/MyTools|Inventory 3\.[4-9]/.test(d.src))ch.push('Δεν βρέθηκε πια Veyon');else if(d.vy&&old.vy&&(d.vy.loc||'')!==(old.vy.loc||''))ch.push('Veyon τοποθεσία: '+(old.vy.loc||'—')+' → '+(d.vy.loc||'—'));
  if(d.boot&&old.boot&&d.boot!==old.boot)ch.push('Εκκίνηση: '+old.boot+' → '+d.boot+' δευτ.');
  var om={};(old.pn||[]).forEach(function(s){var a=s.split('\t');om[a[0].toLowerCase()]=a[1]||''});var nw=[],up=[],nm={};
  (d.sw||[]).forEach(function(p){if(!p.n||PNOISE.test(p.n))return;var k=p.n.toLowerCase();nm[k]=1;if(!(k in om))nw.push(p.n);else if(p.v&&om[k]!==p.v)up.push(p.n+' '+(om[k]||'—')+' → '+p.v)});
  var gone=Object.keys(om).filter(function(k){return !nm[k]}).length;
  if(nw.length)ch.push('Νέα προγράμματα ('+nw.length+'): '+nw.slice(0,8).join(', ')+(nw.length>8?'…':''));if(up.length)ch.push('Νέες εκδόσεις ('+up.length+'): '+up.slice(0,5).join(', ')+(up.length>5?'…':''));if(gone)ch.push('Δεν υπάρχουν πια: '+gone+' προγράμματα');
  return ch}
V.pcQr=function(a){var d=a.d;if(!d)return {html:'<div class="empty">—</div>'};if(a.rid===undefined||a.rid===null)a.rid='';if(!a.rid){var g=pcqGuessRoom(d);if(g)a.rid=g.id}
  var r=room(a.rid),old=pcqOld(r,d.pc),home=pcHome(d.pc),wu=(d.wu&&d.wu.it)||[],age=d.upd&&d.upd.d?Math.floor((new Date(d.t)-new Date(d.upd.d))/864e5):null;
  var h='<div class="card" style="border-left:8px solid var(--pri)"><div class="row"><div class="grow"><div style="font-size:22px;font-weight:700">'+ico('monitor','sm')+esc(d.pc)+'</div><div class="muted">Από '+esc(d.src||'MyTools')+' · '+fdt(d.t)+'</div></div></div>'+
   '<label class="f">Αίθουσα</label><select class="in" id="pqroom"><option value="">— διάλεξε αίθουσα —</option>'+roomsSorted(S.rooms.filter(function(x){return x.active})).map(function(x){return '<option value="'+x.id+'"'+(x.id===a.rid?' selected':'')+'>'+esc(rlabel(x))+'</option>'}).join('')+'</select>'+
   (home&&r&&home.id!==r.id?'<div class="lock">Ο '+esc(d.pc)+' είναι τώρα στην '+esc(home.code)+' και θα μετακινηθεί στην '+esc(r.code)+'.</div>':'')+'</div>';
  var rows=[['Μοντέλο',d.sys?[d.sys.man,d.sys.mod].filter(Boolean).join(' '):''],['CPU / RAM',(d.cpu||'')+(d.ram?' · '+d.ram+' GB':'')],['Windows',d.os?[d.os.cap,d.os.dv].filter(Boolean).join(' ')+' ('+(d.os.bld||'')+')':''],
   ['Τελευταία ενημέρωση',d.upd&&d.upd.kb?d.upd.kb+' · '+fd(d.upd.d)+(age!=null?' ('+age+' ημ.)':''):'—'],['Εκκρεμεί επανεκκίνηση',d.upd&&d.upd.rb?'ΝΑΙ':'όχι'],
   ['Εκκίνηση',d.boot?d.boot+' δευτ.':'—'],['Δίκτυο',d.net?'πύλη '+d.net.gw+' · internet '+d.net.dns+(d.net.mbps?' · κάρτα '+d.net.mbps+' Mbps':'')+(d.net.ip?' · '+d.net.ip:''):'—'],
   ['Οθόνες',(d.mon||[]).map(function(m){return pcqMonTxt(m)+(m.int?' (διαδραστική)':'')}).join(', ')||'—'],['Αφή',d.tch>0?'ναι ('+d.tch+' σημεία)':'όχι'],
   ['Δίσκος C:',d.c?d.c.free+' / '+d.c.gb+' GB ελεύθερα ('+d.c.pct+'%)':'—'],['IP',pcqIp(d)||'—'],['RustDesk ID',rdNorm(d.rd)?rdFmt(d.rd):'δεν βρέθηκε'],['Veyon',d.vy?vyTxt(d.vy):'δεν βρέθηκε'],['Προγράμματα',(d.sw||[]).length+'']];
  h+='<div class="card">'+rows.map(function(x){return '<div class="row" style="gap:10px;margin:3px 0"><span class="muted" style="min-width:190px">'+x[0]+'</span><b class="grow">'+esc(x[1]||'—')+'</b></div>'}).join('')+'</div>';
  h+=!d.wu?'<div class="card"><b>Σημαντικές ενημερώσεις που λείπουν:</b> <span class="muted">δεν ελέγχθηκαν (τα στοιχεία είναι από '+esc(d.src||'Inventory')+'· για έλεγχο χρησιμοποιήστε το MyTools)</span></div>':'<div class="card"><b>Σημαντικές ενημερώσεις που λείπουν: '+wu.length+'</b>'+(d.wu&&d.wu.chk?' <span class="muted">(έλεγχος MyTools '+esc(d.wu.chk)+')</span>':'')+(wu.length?'<div class="muted">'+wu.map(function(u){return esc(u.t)}).join('<br>')+'</div>':'')+'</div>';
  if((d.is||[]).length)h+='<div class="card" style="border-left:8px solid var(--warn)"><b>Ευρήματα</b><div>'+d.is.map(function(i){return '⚠ '+esc(i.t)}).join('<br>')+'</div><label class="row" style="margin-top:10px"><input type="checkbox" id="pqiss" checked style="width:26px;height:26px"> Να γίνουν εκκρεμότητες</label></div>';
  var ch=pcqDiff(d,old);h+='<div class="card"><b>Αλλαγές από την προηγούμενη καταγραφή</b><div class="muted">'+(ch.length?ch.map(esc).join('<br>'):'Καμία αλλαγή')+'</div></div>';
  h+='<div class="btns"><button class="btn ok" data-a="pcqSave">'+ico('save')+' Αποθήκευση στην αίθουσα</button><button class="btn sec" data-a="back">Άκυρο</button></div>'+
   '<p class="muted">Τα στοιχεία γράφονται και στο Inventory στον επόμενο συγχρονισμό.</p>';
  return {title:'Στοιχεία ΗΥ (QR)',html:h}};
A.pcqSave=function(){var c=cur(),d=c.a.d,rid=$('#pqroom').value,r=room(rid);if(!r){toast('Διάλεξε αίθουσα');return}
  var old=pcqOld(r,d.pc),ch=pcqDiff(d,old),rec=pcqRec(d,r,old),mk=$('#pqiss')?$('#pqiss').checked:false;
  invImportRecs([rec],'qr');r=room(rid)||r;
  S.pcstatus=S.pcstatus||{};if(d.wu)S.pcstatus[String(d.pc).toUpperCase()]={pc:d.pc,src:'QR · '+(d.src||''),date:d.t||now(),updates:((d.wu&&d.wu.it)||[]).map(function(u){return {title:u.t,kb:u.kb,kind:u.k}}),programs:(d.sw||[]).length};
  var n=0;if(mk)(d.is||[]).forEach(function(i){if(S.issues.some(function(x){return x.roomId===r.id&&x.status!=='closed'&&x.title===i.t&&x.equip===d.pc}))return;var t=now();
    S.issues.push(touch({id:uid('i'),roomId:r.id,created:t,title:i.t,equip:d.pc,prio:i.l>1?'high':'normal',details:'Από στοιχεία ΗΥ (QR)',status:'open',photos:[],hist:[{d:t,s:'open',n:'Από στοιχεία ΗΥ (QR)'}]}));n++});
  var wn=((d.wu&&d.wu.it)||[]).length;
  S.tasks.push(touch({id:uid('t'),roomId:r.id,type:'pcq',date:now(),title:'Στοιχεία ΗΥ '+d.pc+' (QR)',details:['Από '+(d.src||'MyTools')+' · '+fdt(d.t),'Σημαντικές ενημερώσεις που λείπουν: '+(d.wu?wn:'δεν ελέγχθηκαν'),'Προγράμματα: '+(d.sw||[]).length].concat(ch).join('\n'),programs:[],cons:[],photos:[]}));
  S.qrQ=(S.qrQ||[]).filter(function(x){return x.d.pc!==d.pc}).concat([{d:d,room:{code:r.code,b:r.b,floor:r.floor||''},at:now()}]);
  save();toast('💾 Αποθηκεύτηκε'+(n?' · '+n+' νέες εκκρεμότητες':''));STACK.pop();go('room',{id:r.id},true);if(S.settings.cloudUrl&&navigator.onLine)flushQr(true)};
function flushQr(quiet){var q=(S.qrQ||[]).slice();if(!q.length||!S.settings.cloudUrl)return Promise.resolve(0);var ok=0,chain=Promise.resolve();
  q.forEach(function(x){chain=chain.then(function(){return api('pcqr',{data:x.d,room:x.room}).then(function(j){if(j.inv&&j.inv.ok){S.qrQ=(S.qrQ||[]).filter(function(y){return y!==x&&y.d.pc!==x.d.pc||String(y.at)>String(x.at)});ok++}else x.err=(j.inv&&j.inv.error)||'Inventory'})})});
  return chain.then(function(){return kvPut('state',S)}).then(function(){if(!quiet)toast(ok?'Inventory: ενημερώθηκαν '+ok+' ΗΥ':'Inventory: δεν έγινε ενημέρωση'+((S.qrQ||[])[0]&&S.qrQ[0].err?' — '+S.qrQ[0].err:''),5000);return ok})
   .catch(function(e){(S.qrQ||[]).forEach(function(x){x.err=e.message});if(!quiet)toast('Inventory: '+e.message,5000);return 0})}
function qrQInfo(){var q=S.qrQ||[];if(!q.length)return '';var e=(q.filter(function(x){return x.err})[0]||{}).err||'';
  return '<div class="lock">Στοιχεία ΗΥ από QR σε αναμονή για το Inventory: <b>'+q.length+'</b> ('+esc(q.map(function(x){return x.d.pc}).join(', '))+')'+(e?'<br>Σφάλμα: '+esc(e)+(/Άγνωστη εντολή/.test(e)?' — ανάπτυξε το Apps Script v1.7':/permission|άδεια|Access|denied/i.test(e)?' — δώσε δικαίωμα επεξεργασίας στον φάκελο του Inventory':''):'')+'<br><button class="btn sm sec" data-a="qrFlush">Αποστολή τώρα</button></div>'}
A.qrFlush=function(){flushQr(false).then(function(){render()})};
A.pcqScan=function(e){qrScan(e.getAttribute('data-x'))};

// ---------- CLOUD ----------
var syncT=null,syncing=false;
function setSyncLbl(t){var b=$('#sync');if(b)b.innerHTML=ico('cloud')+'<small>'+esc(String(t).replace(/^☁\s*/,''))+'</small>'}
function scheduleSync(){clearTimeout(syncT);syncT=setTimeout(function(){syncNow(true)},4000)}
function api(op,body){var s=S.settings;if(!s.cloudUrl)return Promise.reject(new Error('Δεν έχει οριστεί cloud'));
  var payload=JSON.stringify(Object.assign({op:op,key:s.cloudKey,app:'ClassInspection',ver:VER},body||{}));
  return fetch(s.cloudUrl,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:payload,redirect:'follow'}).then(function(r){return r.text()}).then(function(t){var j;try{j=JSON.parse(t)}catch(e){throw new Error('Μη έγκυρη απάντηση από το cloud')}if(!j.ok)throw new Error(j.error||'Σφάλμα cloud');return j})}
function payloadData(){return {rooms:S.rooms,visits:S.visits,tasks:S.tasks,issues:S.issues,del:S.del,settings:pickSettings()}}
function pickSettings(){var s=clone(S.settings);delete s.cloudUrl;delete s.cloudKey;delete s.lastSync;delete s.autoSync;delete s.invSince;delete s.invCheck;delete s.wxAt;return s}
function mergeArr(a,b,del){var m={};(a||[]).concat(b||[]).forEach(function(x){if(!x||!x.id)return;var o=m[x.id];if(!o||String(x.mt||'')>String(o.mt||''))m[x.id]=x});return Object.keys(m).filter(function(id){return !del[id]||String(del[id])<String(m[id].mt||'')}).map(function(id){return m[id]})}
function mergeState(remote){var del=Object.assign({},remote.del||{});Object.keys(S.del).forEach(function(k){if(!del[k]||S.del[k]>del[k])del[k]=S.del[k]});
  ['rooms','visits','tasks','issues'].forEach(function(k){S[k]=mergeArr(S[k],remote[k],del)});S.del=del;
  if(remote.settings&&String(remote.settings.mt||'')>String(S.settings.mt||'')){var keep={cloudUrl:S.settings.cloudUrl,cloudKey:S.settings.cloudKey,lastSync:S.settings.lastSync,autoSync:S.settings.autoSync,invSince:S.settings.invSince,invCheck:S.settings.invCheck,wxAt:S.settings.wxAt};S.settings=Object.assign(remote.settings,keep)}}
function syncNow(quiet){if(syncing||!S.settings.cloudUrl)return Promise.resolve();if(!navigator.onLine){setSyncLbl('⏳');return Promise.resolve()}syncing=true;setSyncLbl('⇅…');
  return flushQr(true).catch(function(){}).then(function(){return api('sync',{data:payloadData()})}).then(function(j){mergeState(j.data||{});fixAllLoc();var dd=dedupeRooms();if(dd.length)toast('🧹 Ενώθηκαν '+dd.length+' διπλές αίθουσες',4000);if(j.pcstatus)S.pcstatus=j.pcstatus;S.settings.lastSync=now();return kvPut('state',S)}).then(function(){setSyncLbl('☁ ✓');if(!quiet)toast('☁ Ο συγχρονισμός ολοκληρώθηκε');var c=cur();if(['home','buildings','rooms','room','issues','log','updates','overdue','invFind','pcs'].indexOf(c.v)>=0)render();return uploadPhotos(true)})
   .catch(function(e){setSyncLbl('☁ ⚠');if(!quiet)toast('Συγχρονισμός: '+e.message,4000)}).then(function(){syncing=false})}
function uploadPhotos(quiet){return phKeys().then(function(keys){var chain=Promise.resolve(),n=0;keys.forEach(function(id){chain=chain.then(function(){return phGet(id)}).then(function(p){if(!p||p.up)return;return api('photo',{id:id,d:p.d,roomId:p.roomId,date:p.date}).then(function(){p.up=true;n++;return phPut(id,p)})})});return chain.then(function(){if(!quiet)toast('📷 Ανέβηκαν '+n+' φωτογραφίες')})}).catch(function(e){if(!quiet)toast('Φωτογραφίες: '+e.message,4000)})}
function cloudPhotoGet(id){return api('getphoto',{id:id}).then(function(j){if(j.d){phPut(id,{id:id,d:j.d,roomId:'',date:'',up:true});return j.d}}).catch(function(){return null})}

// ---------- ενημέρωση εφαρμογής ----------
function verCmp(a,b){a=String(a).split('.').map(Number);b=String(b).split('.').map(Number);for(var i=0;i<Math.max(a.length,b.length);i++){var x=a[i]||0,y=b[i]||0;if(x!==y)return x>y?1:-1}return 0}
A.wxUpd=function(){location.href='classinspection:update'};A.wxReload=function(){save();setTimeout(function(){location.reload()},300)};
function updCheck(quiet){if(!S.settings.cloudUrl){if(!quiet)toast('Ρύθμισε πρώτα το cloud (Apps Script)');return}
  api('update',{platform:NA?'android':'web'}).then(function(j){if(!j.version||verCmp(j.version,VER)<=0){if(!quiet)toast('✓ Έχεις την τελευταία έκδοση ('+VER+')');return}
   if(WX){overlay('<h3>Νέα έκδοση '+esc(j.version)+'</h3><p>1. Πάτα «⬇ Ενημέρωση τώρα» (αν ο browser ρωτήσει, «Άνοιγμα Class Inspection»).<br>2. Όταν βγει το μήνυμα «Ενημερώθηκε», πάτα «🔄 Επαναφόρτωση».</p><p class="muted">Αν δεν γίνει τίποτα, κλείσε το παράθυρο και άνοιξέ το από τη συντόμευση «Class Inspection» της επιφάνειας εργασίας (όχι από καρφιτσωμένο εικονίδιο του Edge).</p>'+(j.notes?'<pre style="white-space:pre-wrap;max-height:30vh;overflow:auto">'+esc(j.notes)+'</pre>':'')+'<div class="btns"><button class="btn ok" data-a="wxUpd">⬇ Ενημέρωση τώρα</button><button class="btn" data-a="wxReload">🔄 Επαναφόρτωση</button><button class="btn sec" data-a="ovClose">Αργότερα</button></div>');return}
   overlay('<h3>⬆ Νέα έκδοση '+esc(j.version)+'</h3><div class="muted" style="white-space:pre-wrap">'+esc(j.notes||'')+'</div><div class="btns"><button class="btn ok" id="updGo">Εγκατάσταση</button><button class="btn sec" data-a="ovClose">Αργότερα</button></div>');
   $('#updGo').onclick=function(){$('#updGo').textContent='Λήψη…';api('download',{platform:NA?'android':'web',version:j.version}).then(function(f){closeOverlay();
     if(NA&&NA.installApk){NA.installApk(f.name,f.b64)}else{var a=document.createElement('a');a.href='data:text/html;base64,'+f.b64;a.download=f.name;a.click();toast('Αποθηκεύτηκε το '+f.name+'. Άνοιξέ το αντί για το παλιό αρχείο.',5000)}}).catch(function(e){toast('Λήψη: '+e.message,4000)})}}).catch(function(e){if(!quiet)toast('Ενημέρωση: '+e.message,4000)})}

// ---------- ενέργειες ----------

A.nav=function(e){var a={};['y','z'].forEach(function(k){var v=e.getAttribute('data-'+k);if(v!=null)a[k]=v});go(e.getAttribute('data-x'),a)};
A.back=function(){back()};
A.room=function(e){go('room',{id:e.getAttribute('data-x')})};
A.scan=function(){qrScan()};
A.camClose=function(){camClose()};
A.ovClose=function(){closeOverlay()};
A.camShot=function(){var v=$('#cam video');if(!v||!v.videoWidth){toast('Η κάμερα ξεκινά…');return}var cv=$('#cam canvas.frz');cv.width=v.videoWidth;cv.height=v.videoHeight;cv.getContext('2d').drawImage(v,0,0);if(NA&&NA.vibrate)NA.vibrate(30);camReview(true)};
A.camRetake=function(){camReview(false)};
A.camKeep=function(){var cv=$('#cam canvas.frz');stampAndStore(cv,cv.width,cv.height,'',camRoomLabel());camN++;var n=$('#cam .cnt');n.textContent='📷 '+camN;n.style.display='block';camReview(false)};
A.camFlip=function(){camFacing=camFacing==='environment'?'user':'environment';camStart(camStart._of)};
A.photo=function(e){camSeatSet(e);camOpen('photo')};
A.photoFile=function(e){camSeatSet(e);pickFile('image/*',photoFromFile)};
var camSeat=null;
// v1.9.1: φωτογραφίες που είχαν ήδη τραβηχτεί (άλμπουμ εφαρμογής) → αντίγραφο με στάμπα ΗΥ/θέσης/εργαστηρίου και την αρχική ημερομηνία
A.seatAlbum=function(e){e.setAttribute('data-x','seat');camSeatSet(e);var cs=camSeat,d=cur().a.draft,r=room(d.roomId);if(!cs)return;var used={};d.seats.forEach(function(x){(x.photos||[]).forEach(function(id){used[id]=1})});
  phAll().then(function(all){all=all.filter(function(p){return p.roomId===d.roomId&&!used[p.id]&&!p.seat}).sort(function(x,y){return (x.date||'')<(y.date||'')?1:-1});
    overlay('<b>Φωτογραφίες '+esc(r?r.code:'')+' → '+esc(cs.pc||'Θέση '+cs.n)+'</b><p class="muted">Πάτα όσες θέλεις. Γίνεται αντίγραφο με στάμπα «'+esc(cs.pc||'ΗΥ')+' · Θέση '+cs.n+' · '+esc(r?r.code:'')+' · ημερομηνία λήψης».</p>'+
     (all.length?'<div class="gal" style="max-height:60vh;overflow:auto">'+all.map(function(p){phCache[p.id]=p.d;return '<div><div class="ph" data-a="seatAlbPick" data-x="'+p.id+'"><img src="'+p.d+'"></div><div class="cap">'+fdt(p.date)+'</div></div>'}).join('')+'</div>':'<div class="empty">Δεν υπάρχουν άλλες φωτογραφίες αυτής της αίθουσας στο άλμπουμ. Χρησιμοποίησε «Από αρχείο» για φωτογραφίες της Συλλογής.</div>')+
     '<div class="btns"><button class="btn sec" data-a="ovClose">Τέλος</button></div>')})};
A.seatAlbPick=function(e){var id=e.getAttribute('data-x');if(e.getAttribute('data-done'))return;e.setAttribute('data-done','1');e.style.opacity='.35';
  phGet(id).then(function(p){if(!p)return;var im=new Image();im.onload=function(){stampAndStore(im,im.naturalWidth,im.naturalHeight,'',room(p.roomId)||camRoomLabel(),p.date,true)};im.src=p.d})};function camSeatSet(e){camSeat=null;if(e&&e.getAttribute('data-x')==='seat'){syncVisitDraft();var d=cur().a.draft,i=+e.getAttribute('data-y'),s=d&&d.seats&&d.seats[i];if(s)camSeat={i:i,n:s.n,pc:s.pc||''}}}
A.phRm=function(e){var id=e.getAttribute('data-x');ask('Αφαίρεση φωτογραφίας;',function(){var p=$('.ph[data-ph="'+id+'"]');if(p)p.remove();phDel(id)})};
A.roomAdd=function(e){go('roomEdit',{b:e.getAttribute('data-x')||'D',f:e.getAttribute('data-y')||''})};
A.roomSave=function(e){var id=e.getAttribute('data-x'),r=id?room(id):cur().a.draft,ob=r.b,of=r.floor||'',oc=r.code;readForm(r);
  if(r.b!==ob||(r.floor||'')!==of){var l=codeLoc(r.code);r.locLock=!(l&&l.b===r.b&&l.floor===r.floor)}else if(r.code!==oc)fixLoc(r);r.seats=Math.max(0,Math.min(30,r.seats||0));r.seatsUser=true;if(!r.code){toast('Συμπλήρωσε κωδικό αίθουσας');return}
  if(!id){var ex=roomByCode(r.code);if(ex){toast('Υπάρχει ήδη αίθουσα '+r.code);return}r.pc=r.pc||r.code;S.rooms.push(r)}touch(r);save();toast('💾 Αποθηκεύτηκε');if(id)back();else go('room',{id:r.id},true)};
A.locEdit=function(e){go('roomEdit',{y:e.getAttribute('data-x')})};
A.locAuto=function(e){var r=room(e.getAttribute('data-x'));r.locLock=false;fixLoc(r);touch(r);save();toast('Θέση: '+BLD[r.b].n+' · '+(r.floor||'—'));render()};
A.roomDel=function(e){var id=e.getAttribute('data-x');ask('Διαγραφή της αίθουσας και όλου του ιστορικού της;',function(){['visits','tasks','issues'].forEach(function(k){S[k].filter(function(x){return x.roomId===id}).forEach(function(x){S.del[x.id]=now()});S[k]=S[k].filter(function(x){return x.roomId!==id})});delRec('rooms',id);home();go('buildings')},'Διαγραφή')};
A.progAdd=function(e){var r=room(e.getAttribute('data-x')),n=$('#pn').value.trim();if(!n)return;addProgram(r,n,$('#pv').value.trim(),'manual');if(S.settings.programs.indexOf(n)<0){S.settings.programs.push(n);S.settings.mt=now()}save();render()};
A.progDel=function(e){var p=e.getAttribute('data-x').split('|'),r=room(p[0]);r.programs=r.programs.filter(function(x){return x.name!==p[1]});touch(r);save();render()};
A.vKind=function(e){syncVisitDraft();var c=cur(),d=c.a.draft;d.kind=e.getAttribute('data-x');if(d.kind!=='extra')d.reason=d.reason||'';render()};
A.visit=function(e){var p=e.getAttribute('data-x').split('|');wk().act='visit';go('visit',{rid:p[0],kind:p[1]})};
A.vs=function(e){syncVisitDraft();var d=cur().a.draft,i=+e.getAttribute('data-x'),s=e.getAttribute('data-y');d.items[i].s=d.items[i].s===s?'':s;var row=e.closest('.chk');$$('.seg button',row).forEach(function(b){b.classList.toggle('on',b.getAttribute('data-y')===d.items[i].s)});var nt=$('.nt',row);nt.style.display=(d.items[i].s==='warn'||d.items[i].s==='bad'||nt.value)?'':'none';if(d.items[i].s==='warn'||d.items[i].s==='bad')nt.focus()};
A.allOk=function(){syncVisitDraft();var d=cur().a.draft;d.items.forEach(function(i){if(!i.s)i.s='ok'});render()};
A.vAddItem=function(){syncVisitDraft();var v=$('#vextra').value.trim();if(!v)return;cur().a.draft.items.push({k:uid('x'),l:v,s:'',n:''});render()};
function mkVisitIssues(v,mk){var n=0;
  if(v.seats){v.seats.forEach(function(x){if(!x.found)delete x.found;if(!x.done)delete x.done;if(x.photos&&!x.photos.length)delete x.photos});delete v.openSeat;if(!v.open&&!v.seats.some(function(x){return LCK.some(function(k){return x.c[k[0]]})||seatHas(x)}))delete v.seats;else if(mk)seatProblems(v).forEach(function(p){if(p.st!=='bad')return;var t='Θέση '+p.s.n+': '+p.k[1]+((p.s.found||p.s.note)?' — '+(p.s.found||p.s.note):'');if(S.issues.some(function(i){return i.roomId===v.roomId&&i.status!=='closed'&&i.seat===p.s.n&&i.chk===p.k[0]}))return;S.issues.push(touch({id:uid('i'),roomId:v.roomId,created:v.date,title:t,equip:p.s.pc||('Θέση '+p.s.n),prio:'normal',details:seatText(p.s,'\n'),status:'open',chk:p.k[0],seat:p.s.n,fromVisit:v.id,photos:[],hist:[{d:v.date,s:'open',n:'Από επιθεώρηση εργαστηρίου'}]}));n++})}
  if(mk)v.items.forEach(function(it){if(it.s!=='bad')return;var dup=S.issues.some(function(i){return i.roomId===v.roomId&&i.status!=='closed'&&i.chk===it.k});if(dup)return;
    S.issues.push(touch({id:uid('i'),roomId:v.roomId,created:v.date,title:it.l+(it.n?': '+it.n:''),equip:'',prio:'normal',details:it.n,status:'open',chk:it.k,fromVisit:v.id,photos:v.photos.slice(),hist:[{d:v.date,s:'open',n:'Από '+(v.kind==='extra'?'έκτακτη επίσκεψη':'επιθεώρηση')}]}));n++});
  return n}
function visitCheck(d){if(d.kind==='extra'&&!d.reason){toast('Γράψε τον λόγο της έκτακτης επίσκεψης');$('#vreason').focus();return false}
  if(d.sysEdit&&!d.sys.t){toast('Διάλεξε τον τύπο συστήματος της αίθουσας');return false}return true}
function visitSys(d,v){if(d.sysEdit){var sr=room(v.roomId);sysSet(sr,clone(d.sys),v.date,'Από '+(v.kind==='extra'?'έκτακτη επίσκεψη':'επιθεώρηση'))}}
A.visitSave=function(){syncVisitDraft0();var d=cur().a.draft;if(!visitCheck(d))return;
  var mk=d.mkIssues,v=visitFromDraft(d);
  if(v.open){addDay(v,v.date);delete v.open;delete v.base;if(vDays(v)<=1&&lday(v.start)===lday(v.date)){delete v.start;delete v.days}}
  upsertVisit(v);visitSys(d,v);var n=mkVisitIssues(v,mk);
  if(v.seats)delete v.openSeat;
  if(v.items.some(function(i){return i.k==='upd'&&i.s==='ok'})){var r=room(v.roomId),k=r&&r.pc&&r.pc.toUpperCase();if(k&&S.pcstatus[k]){S.pcstatus[k].seenOk=v.date}}
  if(!d.edit)vdDel(v.roomId);save();toast((d.open?'✅ Η επίσκεψη ολοκληρώθηκε':'💾 Αποθηκεύτηκε')+(n?' · '+n+' νέες εκκρεμότητες':''));if(d.edit){back();return}afterSave(v.roomId,d.open?'Επίσκεψη ολοκληρώθηκε':'Επιθεώρηση αποθηκεύτηκε')};
// τέλος ημέρας: η επίσκεψη μένει ανοιχτή, οι ✗ γίνονται αμέσως εκκρεμότητες
A.visitDay=function(){syncVisitDraft0();var d=cur().a.draft;if(!visitCheck(d))return;var t=now();
  var v=visitFromDraft(d);v.open=true;v.start=v.start||v.date;v.date=t;v.days=v.days||[];var ch=addDay(v,t);
  upsertVisit(v);visitSys(d,v);var n=mkVisitIssues(v,d.mkIssues);vdDel(v.roomId);save();
  toast('📅 '+(ch?'Αποθηκεύτηκε η ημέρα '+fd(t):'Η επίσκεψη μένει ανοιχτή')+(n?' · '+n+' νέες εκκρεμότητες':'')+' · συνέχεια από την αίθουσα',4000);back()};
A.visitPause=A.visitDay;
A.visitEdit=function(e){var v=null,id=e.getAttribute('data-x');S.visits.forEach(function(x){if(x.id===id)v=x});if(!v)return;var r=room(v.roomId);if(!r){toast('Η αίθουσα δεν υπάρχει');return}
  var d=clone(v);d.photos=d.photos||[];d.cons=d.cons||[];d.notes=d.notes||'';d.reason=d.reason||'';d.mkIssues=false;d.sys=clone(sysOf(r));d.sysEdit=false;d.edit=true;if(d.seats===undefined)d.seats=null;if(d.seats)d.seats.forEach(function(x){if(x.note&&!x.found&&!x.done){x.found=x.note}delete x.note});d.openSeat=-1;
  go('visit',{rid:r.id,kind:v.kind,draft:d})};
A.seatEdit=function(e){var p=e.getAttribute('data-x').split('|');A.visitEdit({getAttribute:function(){return p[0]}});var c=cur();if(c.v!=='visit')return;var d=c.a.draft;if(!d.seats)return;var n=+p[1];d.only=n;d.seats.forEach(function(x,k){if(x.n===n)d.openSeat=k});render()};
A.seatEditAll=function(){syncVisitDraft0();var d=cur().a.draft;delete d.only;render()};
A.taskRoom=function(e){wk().act='task';go('taskNew',{rid:e.getAttribute('data-x')})};
A.tType=function(e){syncTaskDraft();cur().a.draft.type=e.getAttribute('data-x');render()};
A.tPick=function(){syncTaskDraft();go('pickRooms',{target:cur().a.draft})};
A.pk=function(e){var d=cur().a.target,id=e.getAttribute('data-x'),i=d.rooms.indexOf(id);if(i>=0)d.rooms.splice(i,1);else d.rooms.push(id);e.classList.toggle('on');$('[data-a="back"]').textContent='✓ Τέλος ('+d.rooms.length+')'};
A.pkB=function(e){var d=cur().a.target,b=e.getAttribute('data-x');S.rooms.forEach(function(r){if(r.b===b&&r.active&&d.rooms.indexOf(r.id)<0)d.rooms.push(r.id)});render()};
A.pkF=function(e){var d=cur().a.target,b=e.getAttribute('data-x'),f=e.getAttribute('data-y');S.rooms.forEach(function(r){if(r.b===b&&r.active&&(r.floor||'—')===f&&d.rooms.indexOf(r.id)<0)d.rooms.push(r.id)});render()};
A.pkNone=function(){cur().a.target.rooms=[];render()};
A.tProg=function(e){syncTaskDraft();var d=cur().a.draft,p=e.getAttribute('data-x'),i=d.programs.indexOf(p);if(i>=0)d.programs.splice(i,1);else d.programs.push(p);render()};
A.tProgAdd=function(){syncTaskDraft();var v=$('#tnp').value.trim();if(!v)return;var d=cur().a.draft;if(d.programs.indexOf(v)<0)d.programs.push(v);if(S.settings.programs.indexOf(v)<0){S.settings.programs.push(v);S.settings.mt=now();save()}render()};
A.taskSave=function(){syncTaskDraft();var d=cur().a.draft;if(!d.rooms.length){toast('Διάλεξε τουλάχιστον μία αίθουσα');return}
  if(d.edit){var t=null;S.tasks.forEach(function(x){if(x.id===d.edit)t=x});if(t){t.type=d.type;t.date=d.date;t.title=d.title;t.details=d.details;t.programs=d.programs.slice();t.cons=d.cons;t.photos=d.photos;touch(t);
    if(d.type==='inst'||d.type==='upd'){var er=room(t.roomId);if(er)d.programs.forEach(function(p){addProgram(er,p,'','task',d.date)})}}save();toast('💾 Αποθηκεύτηκε');back();return}var batch=d.rooms.length>1?uid('b'):'';
  d.rooms.forEach(function(rid,ix){var t=touch({id:uid('t'),roomId:rid,type:d.type,date:d.date,title:d.title,details:d.details,programs:d.programs.slice(),cons:ix===0||!batch?d.cons:[],photos:ix===0||!batch?d.photos:[],batch:batch});S.tasks.push(t);
    if(d.type==='inst'||d.type==='upd'){var r=room(rid);d.programs.forEach(function(p){addProgram(r,p,'',d.type==='inst'?'task':'task',d.date)})}});
  if(batch&&d.cons.length)toast('Η κατανάλωση καταγράφηκε μία φορά (στην πρώτη αίθουσα)');
  save();toast('💾 Καταγράφηκαν '+d.rooms.length+' εργασίες');if(d.rooms.length===1)afterSave(d.rooms[0],'Εργασία καταγράφηκε');else{STACK.pop();render()}};
A.issueEdit=function(e){var i=null,id=e.getAttribute('data-x');S.issues.forEach(function(x){if(x.id===id)i=x});if(!i)return;go('issueNew',{draft:{edit:i.id,roomId:i.roomId,title:i.title||'',equip:i.equip||'',prio:i.prio||'normal',details:i.details||'',photos:(i.photos||[]).slice()}})};
A.issueNew=function(e){wk().act='issue';go('issueNew',{rid:e.getAttribute('data-x')})};
A.iEq=function(e){syncIssueDraft();cur().a.draft.equip=e.getAttribute('data-x');render()};
A.iPr=function(e){syncIssueDraft();cur().a.draft.prio=e.getAttribute('data-x');render()};
A.issueSave=function(){syncIssueDraft();var d=cur().a.draft;if(!d.title){toast('Γράψε τίτλο');return}
  if(d.edit){var it=null;S.issues.forEach(function(x){if(x.id===d.edit)it=x});if(it){it.title=d.title;it.equip=d.equip;it.prio=d.prio;it.details=d.details;it.photos=d.photos;it.hist.push({d:now(),s:it.status,n:'Επεξεργασία στοιχείων'});touch(it)}save();toast('💾 Αποθηκεύτηκε');back();return}var t=now();S.issues.push(touch({id:uid('i'),roomId:d.roomId,created:t,title:d.title,equip:d.equip,prio:d.prio,details:d.details,status:'open',photos:d.photos,hist:[{d:t,s:'open',n:'Καταγραφή'}]}));save();toast('💾 Καταγράφηκε');afterSave(d.roomId,'Φθορά καταγράφηκε')};
A.issue=function(e){go('issue',{x:e.getAttribute('data-x')})};
A.iSt=function(e){var p=e.getAttribute('data-x').split('|'),i=null;S.issues.forEach(function(x){if(x.id===p[0])i=x});var st=p[1]||i.status,n=$('#inote').value.trim(),ph=readPhotos();if(!p[1]&&!n&&!ph.length){toast('Γράψε σημείωση');return}
  var t=now();if(st==='wait'){i.waitUntil=p[2]||''}else if(p[1])delete i.waitUntil;
  i.hist.push({d:t,s:st,n:n||(st==='closed'?'Επιλύθηκε':st==='prog'?'Σε εξέλιξη':st==='wait'?'Περιμένει ανταλλακτικό'+(i.waitUntil?' (αναμένεται '+fd(i.waitUntil+'T12:00')+')':''):'Επαναφορά')});i.status=st;if(st==='closed')i.closed=t;i.photos=(i.photos||[]).concat(ph);touch(i);
  if(st==='closed'&&i.fromVisit)setTimeout(function(){toast('✅ Ενημερώθηκε και η αναφορά της επίσκεψης',3500)},600);
  if(st==='closed'&&n){S.tasks.push(touch({id:uid('t'),roomId:i.roomId,type:'rep',date:t,title:'Επίλυση: '+i.title,details:n,programs:[],cons:[],photos:ph,issueId:i.id}))}
  save();toast('💾 Ενημερώθηκε');render()};
A.iWait=function(e){var id=e.getAttribute('data-x'),dt=new Date(Date.now()+7*864e5);
  overlay('<h3>📦 Περιμένει ανταλλακτικό</h3><p class="muted">Πότε περιμένεις να έρθει; Εκείνη τη μέρα θα σου το θυμίσει η κάρτα «Σήμερα».</p><label class="f">Αναμένεται</label><input class="in" type="date" id="iwd" value="'+lday(dt.toISOString())+'"><div class="btns"><button class="btn ok" id="iwOk">💾 Αποθήκευση</button><button class="btn sec" data-a="ovClose">Άκυρο</button></div>');
  $('#iwOk').onclick=function(){var v=$('#iwd').value;closeOverlay();var b=document.createElement('button');b.setAttribute('data-x',id+'|wait|'+v);A.iSt(b)}};
A.isF=function(e){cur().a.st=e.getAttribute('data-x');render()};
A.logF=function(e){cur().a[e.getAttribute('data-x')]=e.getAttribute('data-y');cur().a.lim=60;render()};
A.logMore=function(){cur().a.lim=(cur().a.lim||60)+60;render()};
A.visitView=function(e){go('visitView',{x:e.getAttribute('data-x')})};
A.taskView=function(e){go('taskView',{x:e.getAttribute('data-x')})};
A.recDel=function(e){var p=e.getAttribute('data-x').split('|');ask('Οριστική διαγραφή της καταγραφής;',function(){delRec(p[0],p[1]);back()},'Διαγραφή')};
A.cq=function(e){var b=e.parentNode.querySelector('.cqv');b.textContent=Math.max(0,+b.textContent+ +e.getAttribute('data-x'))};
A.roomReport=function(e){var t=new Date();go('report',{d:{type:'room',rid:e.getAttribute('data-x'),from:'2000-01-01',to:t.toISOString().slice(0,10),photos:true}})};
A.rType=function(e){syncRepDraft();cur().a.d.type=e.getAttribute('data-x');if(cur().a.d.type==='room'&&!cur().a.d.rid&&S.rooms[0])cur().a.d.rid=roomsSorted()[0].id;render()};
A.rMake=function(){syncRepDraft();go('report',{d:clone(cur().a.d)})};
A.rDelRow=function(e){var tr=e.closest('tr');tr.remove();cur().a.html=$('#rep').innerHTML};
A.rPrint=function(){var d=cur().a.d,r=d.type==='room'?room(d.rid):null;if(d.type==='lab')S.visits.forEach(function(x){if(x.id===d.vid)r=room(x.roomId)});doPrint('<div class="pv">'+$('#rep').innerHTML+'</div>','ClassInspection_'+(r?r.code+'_':'')+RT[d.type].replace(/[^A-Za-zΑ-Ωα-ωάέήίόύώ0-9]+/g,'_')+'_'+stamp())};
A.rHtml=function(){var d=cur().a.d;saveFile('ClassInspection_Anafora_'+stamp()+'.html','<!DOCTYPE html><html><head><meta charset="utf-8"><title>Αναφορά</title><style>body{font-family:Arial,sans-serif}table{width:100%;border-collapse:collapse;font-size:13px}th,td{border:1px solid #999;padding:4px}th{background:#e8edf3}.noprint{display:none}img{max-width:160px}.pgrid{display:grid;grid-template-columns:1fr 1fr;gap:4mm;page-break-before:always;break-before:page}.pgrid figure{margin:0;break-inside:avoid}.pgrid img{width:100%;height:72mm;max-width:none;object-fit:contain;background:#f2f2f2}.pgrid figcaption{font-size:11px;margin-top:1mm}.pfig{display:inline-block;vertical-align:top;margin:2px 4px 2px 0;max-width:170px}.pcap{display:block;font-size:10px;color:#333}</style></head><body>'+$('#rep').innerHTML.replace(/contenteditable="true"/g,'')+'</body></html>','text/html')};
A.qrF=function(e){cur().a.b=e.getAttribute('data-x');render()};
A.qrDo=function(){doPrint($('#qrsheet').outerHTML,'ClassInspection_QR')};
A.setPeriod=function(){prompt2('Περίοδος τακτικής επιθεώρησης (ημέρες)',S.settings.periodDays,function(v){v=parseInt(v,10);if(v>0){S.settings.periodDays=v;S.settings.mt=now();save();render()}},'number')};
A.clMv=function(e){var p=e.getAttribute('data-x').split('|'),i=+p[0],j=i+(+p[1]),l=S.settings.checklist;readCl();if(j<0||j>=l.length)return;var t=l[i];l[i]=l[j];l[j]=t;render()};
function readCl(){$$('[data-cl]').forEach(function(e){S.settings.checklist[+e.getAttribute('data-cl')].l=e.value.trim()})}
A.clDel=function(e){readCl();S.settings.checklist.splice(+e.getAttribute('data-x'),1);render()};
A.clAdd=function(){readCl();var v=$('#clnew').value.trim();if(!v)return;S.settings.checklist.push({k:uid('c'),l:v});render()};
A.clSave=function(){readCl();S.settings.checklist=S.settings.checklist.filter(function(c){return c.l});S.settings.mt=now();save();toast('💾 Αποθηκεύτηκε');back()};
A.clReset=function(){ask('Επαναφορά της προεπιλεγμένης λίστας;',function(){S.settings.checklist=defChecklist();S.settings.mt=now();save();render()})};
A.slUp=function(e){var p=e.getAttribute('data-x').split('|'),l=S.settings[p[0]],x=l.splice(+p[1],1)[0];l.unshift(x);S.settings.mt=now();save();render()};
A.slDel=function(e){var p=e.getAttribute('data-x').split('|');S.settings[p[0]].splice(+p[1],1);S.settings.mt=now();save();render()};
A.slAdd=function(e){var k=e.getAttribute('data-x'),v=$('#slnew').value.trim();if(!v)return;S.settings[k].push(v);S.settings.mt=now();save();render()};
A.rhSave=function(){S.settings.reportHead=$('#rh').value.trim();S.settings.reportSign=$('#rs').value.trim();S.settings.mt=now();save();toast('💾 Αποθηκεύτηκε');back()};
A.roomsPaste=function(){var r=importRoomsText($('#rpaste').value);toast('Νέες αίθουσες: '+r[0]+' · ενημερώθηκαν: '+r[1],4000)};
A.roomsFile=function(){pickFile('.csv,.txt,.json,.html,.htm',function(f){readFileText(f).then(function(t){var r;if(/\.html?$/i.test(f.name))r=importRoomsHtml(t);else{try{r=importRoomsJson(JSON.parse(t.replace(/^﻿/,'')))}catch(e){r=importRoomsText(t)}}toast('Νέες αίθουσες: '+r[0]+' · υπήρχαν ήδη: '+r[1],4000)})})};
A.cloudSave=function(){var cu=$('#cu').value.trim(),an=anagDec(cu);if(an){$('#cu').value=an.u;$('#ck').value=an.k}S.settings.cloudUrl=$('#cu').value.trim();S.settings.cloudKey=$('#ck').value.trim();S.settings.autoSync=$('#ca').checked;kvPut('state',S);if(!S.settings.cloudUrl){toast('Αποθηκεύτηκε');return}
  api('ping').then(function(j){toast('✓ Σύνδεση OK · '+(j.name||'cloud'));return syncNow()}).catch(function(e){toast('✗ '+e.message,5000)})};
A.syncNow=function(){syncNow()};
// v1.15: κωδικός σύνδεσης κοινού cloud (ANAG1:base64(JSON{u,k})), ίδιος για Class Inspection, Inventory, MyTools
function anagEnc(u,k){return 'ANAG1:'+b64utf8(JSON.stringify({u:u,k:k}))}
function anagDec(t){t=String(t||'').trim();if(!/^ANAG1:/i.test(t))return null;try{var o=JSON.parse(decodeURIComponent(escape(atob(t.slice(6).replace(/\s+/g,'')))));return o&&o.u?{u:String(o.u),k:String(o.k||'')}:null}catch(e){return null}}
A.anagCopy=function(){var pk=($('#cpk')&&$('#cpk').value.trim())||S.settings.cloudKey,c=anagEnc(S.settings.cloudUrl,pk);
  var done=function(){toast('📋 Ο κωδικός αντιγράφηκε'+(pk===S.settings.cloudKey?' (με το κύριο κλειδί)':' (κλειδί υπολογιστών)'),3500)};
  overlay('<h3>🔗 Κωδικός σύνδεσης</h3><p class="muted">Επικόλλησέ τον στο Inventory και στο MyTools: Ρυθμίσεις → «Κοινό cloud».</p><textarea class="in" id="anc" readonly style="min-height:90px;font-family:monospace;font-size:12px">'+esc(c)+'</textarea><div class="btns"><button class="btn" id="ancCp">📋 Αντιγραφή</button><button class="btn sec" data-a="ovClose">Κλείσιμο</button></div>');
  $('#ancCp').onclick=function(){var ta=$('#anc');ta.select();try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(c).then(done,function(){document.execCommand('copy');done()})}else{document.execCommand('copy');done()}}catch(e){toast('Επίλεξε το κείμενο και αντέγραψέ το')}}};
// v1.15: κάρτα ΗΥ — ό,τι ξέρουν για έναν υπολογιστή το Inventory, το MyTools και το Class Inspection
function allPcs(){var m={};function add(k,o){k=String(k||'').trim().toUpperCase();if(!k)return;var x=m[k]||(m[k]={pc:k});Object.keys(o).forEach(function(z){if(o[z]!=null&&o[z]!=='')x[z]=o[z]})}
  S.rooms.forEach(function(r){if(r.merged||!r.active)return;((r.inv&&r.inv.pcs)||[]).forEach(function(p){add(p.pc,{rid:r.id,seat:p.seat||null,p:p})});if(r.pc&&!isLab(r)&&!m[String(r.pc).toUpperCase()])add(r.pc,{rid:r.id})});
  Object.keys(S.pcstatus||{}).forEach(function(k){add(k,{st:S.pcstatus[k]})});
  S.visits.forEach(function(v){(v.seats||[]).forEach(function(x){if(x.pc&&!m[String(x.pc).toUpperCase()])add(x.pc,{rid:v.roomId,seat:x.n})})});return m}
function pcIss(pc,rid,seat){pc=String(pc).toUpperCase();return S.issues.filter(function(i){return i.roomId===rid&&i.status!=='closed'&&(String(i.equip||'').toUpperCase()===pc||(seat!=null&&i.seat!=null&&String(i.seat)===String(seat)))})}
V.pcCard=function(a){var K=String(a.pc||'').toUpperCase(),x=allPcs()[K];if(!x)return {title:K,html:'<div class="empty">Δεν υπάρχουν στοιχεία για '+esc(K)+'.</div>'};
  var r=x.rid?room(x.rid):null,p=x.p,st=x.st||S.pcstatus[K],l=pcLog(K),iss=r?pcIss(K,r.id,x.seat):[];
  var h='<div class="card"><div style="font-size:22px;font-weight:700">🖥️ '+esc(K)+'</div><div class="muted">'+(r?'Αίθουσα <a href="#" data-a="room" data-x="'+r.id+'">'+esc(rlabel(r))+'</a> · '+BLD[r.b].n+(x.seat?' · θέση '+esc(x.seat):''):'Χωρίς αίθουσα')+'</div></div>';
  h+='<div class="card"><b>📦 Inventory</b><div class="muted">'+(p?pcLine(p)+'<br>Καταγραφή: '+fdt(p.date):'Δεν υπάρχει καταγραφή Inventory.')+'</div></div>';
  h+='<div class="card"><b>🔄 MyTools</b><div class="muted">'+(st?(st.updates&&st.updates.length?'<span class="tag warn">'+st.updates.length+' σημαντικές ενημερώσεις</span><br>'+st.updates.map(function(u){return esc(u.title||u)}).join('<br>'):'<span class="tag ok">Ενημερωμένος</span>')+'<br>Έλεγχος: '+fdt(st.date)+' ('+esc(st.src||'')+')'+(st.ip?' · IP '+esc(st.ip):'')+(st.rd?' · RustDesk '+esc(st.rd):''):'Δεν έχει στείλει κατάσταση.')+'</div>'+(r&&p?rdRow(r,p):'')+'</div>';
  h+='<h2>Ανοιχτές φθορές ('+iss.length+')</h2>'+(iss.length?issueList(iss):'<div class="empty" style="padding:12px">Καμία ανοιχτή φθορά για αυτόν τον ΗΥ. 👍</div>');
  h+='<h2>Έλεγχοι εργαστηρίου</h2>'+(l.length?'<div class="list">'+l.slice(0,10).map(function(e){return '<div class="it"><span class="ic">✅</span><div class="bd"><div class="tt">'+fd(e.d)+' · θέση '+e.s.n+'</div><div class="ss">'+esc(seatText(e.s))+'</div></div><button class="btn sm sec" data-a="seatEdit" data-x="'+e.v.id+'|'+e.s.n+'">'+ico('edit')+'</button></div>'}).join('')+'</div>':'<div class="empty" style="padding:12px">Χωρίς παρατηρήσεις από ελέγχους.</div>');
  if(r)h+='<div class="btns"><button class="btn sec" data-a="issueNew" data-x="'+r.id+'">🔴 Νέα φθορά στην αίθουσα</button><button class="btn sec" data-a="room" data-x="'+r.id+'">🏫 Αίθουσα</button></div>';
  return {title:'Κάρτα ΗΥ '+K,html:h}};
A.cloudPhotos=function(){uploadPhotos(false)};
A.updCheck=function(){updCheck(false)};
A.expAll=function(e){var withPh=e.getAttribute('data-x')==='1';var o=clone(S);delete o.settings.cloudKey;(withPh?phKeys().then(function(k){return Promise.all(k.map(phGet))}):Promise.resolve([])).then(function(ph){o.photos=ph;saveFile('ClassInspection_'+(withPh?'OLA-FOTO_':'OLA_')+stamp()+'.json',JSON.stringify(o))})};
A.impAll=function(){pickFile('.json',function(f){readFileText(f).then(function(t){var o;try{o=JSON.parse(t)}catch(e){toast('Μη έγκυρο αρχείο');return}if(o.app!=='ClassInspection'){toast('Δεν είναι αρχείο Class Inspection');return}
  overlay('<h3>Εισαγωγή αντιγράφου</h3><p>Αίθουσες: '+o.rooms.length+' · Επιθεωρήσεις: '+o.visits.length+' · Εργασίες: '+o.tasks.length+' · Φθορές: '+o.issues.length+(o.photos&&o.photos.length?' · Φωτογραφίες: '+o.photos.length:'')+'</p><div class="btns"><button class="btn" id="imM">⇄ Συγχώνευση</button><button class="btn bad" id="imR">Αντικατάσταση όλων</button><button class="btn sec" data-a="ovClose">Άκυρο</button></div>');
  function fin(){(o.photos||[]).forEach(function(p){phPut(p.id,p)});closeOverlay();save();toast('✓ Η εισαγωγή ολοκληρώθηκε');home()}
  $('#imM').onclick=function(){o.settings.mt='';mergeState(o);fin()};$('#imR').onclick=function(){var keep={cloudUrl:S.settings.cloudUrl,cloudKey:S.settings.cloudKey,autoSync:S.settings.autoSync};var ps=o.photos;delete o.photos;S=o;S.del=S.del||{};S.pcstatus=S.pcstatus||{};Object.assign(S.settings,keep);o.photos=ps;fin()}})})};

document.addEventListener('click',function(ev){var e=ev.target.closest('[data-a]');if(!e)return;var a=e.getAttribute('data-a');if(A[a]){ev.preventDefault();A[a](e)}});

// ---------- εκκίνηση ----------
function boot(){
  document.body.innerHTML='<div id="top"><button class="tb hid" id="bBack" title="Πίσω">'+ico('back')+'</button><button class="tb hid" id="bHome" title="Αρχική">'+ico('home')+'</button><img id="logo" src="'+LOGO+'" alt=""><h1 id="ttl">'+APP+'</h1><button class="tb" id="sync" title="Συγχρονισμός">☁</button></div><main id="main"></main><nav id="bbar"></nav><div id="toast"></div><div id="printArea"></div>';
  $('#bBack').onclick=back;$('#bHome').onclick=home;$('#sync').onclick=function(){if(S.settings.cloudUrl)syncNow();else go('setCloud')};
  kvGet('state').then(function(st){
    if(!st){st=blank();seedRooms(st)}
    S=st;S.del=S.del||{};S.pcstatus=S.pcstatus||{};
    if((S.schema||1)<2){var sd={};SEED.forEach(function(x){sd[x[0]]=x[2]});S.rooms.forEach(function(r){if(sd[r.code]!==undefined&&r.floor===sd[r.code]&&!r.inv){var g=guessFloor(r.code);if(g&&g!==r.floor){r.floor=g;touch(r)}}});S.schema=2}
    if(S.schema<3){var cl=S.settings.checklist;cl.forEach(function(c){if(c.k==='net'&&c.l==='Δίκτυο / Internet')c.l='Σύνδεση internet (ταχύτητα)'});defChecklist().forEach(function(c){if(!cl.some(function(x){return x.k===c.k}))cl.push(c)});S.settings.mt=now();S.rooms.forEach(sysApplyGuess);S.schema=3}
    if(S.schema<4){S.rooms.forEach(function(r){var ps=(r.inv&&r.inv.pcs)||[];if(ps.length&&ps.every(function(p){return labOfPc(p.pc)}))r.auto=true});ensureLabs(S);S.schema=4}
    if(S.schema<5){fixAllLoc();S.schema=5}
    if(S.vdrafts&&Object.keys(S.vdrafts).length){vdMigrate();kvPut('state',S)}
    if(dedupeRooms().length)kvPut('state',S);
    var b=blank().settings;Object.keys(b).forEach(function(k){if(S.settings[k]===undefined)S.settings[k]=b[k]});
    if(WX&&WX.url&&WX.at&&WX.at!==S.settings.wxAt){S.settings.cloudUrl=WX.url;S.settings.cloudKey=WX.key||'';S.settings.wxAt=WX.at;kvPut('state',S)}
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
    setSyncLbl(S.settings.cloudUrl?'☁':'☁ ✕');home();
    (function(){var t0=Date.now(),p=S.settings.cloudUrl?syncNow(true):Promise.resolve();Promise.race([p,new Promise(function(r){setTimeout(r,8000)})]).catch(function(){}).then(function(){setTimeout(function(){if(STACK.length===1&&cur().v==='home')render();remindAuto()},Math.max(0,1200-(Date.now()-t0)))})})();
    if(S.settings.cloudUrl){setTimeout(function(){updCheck(true)},5000);setTimeout(function(){if(S.settings.invAuto!==false&&(!S.settings.invCheck||Date.now()-new Date(S.settings.invCheck)>12*36e5))invCloud(true)},9000)}
    window.addEventListener('online',function(){if(S.settings.cloudUrl)syncNow(true)});
  }).catch(function(e){document.body.innerHTML='<div class="empty">Σφάλμα αποθήκευσης: '+esc(e.message)+'</div>'});
  window.addEventListener('beforeunload',function(){if(dirty)kvPut('state',S)});
  document.addEventListener('visibilitychange',function(){if(document.hidden&&S)kvPut('state',S)});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();

// ---------- v1.10 ----------
function stickTop(){try{var t=$('#top'),m=$('#mbar'),h=(t?t.offsetHeight:0)+(m&&m.offsetParent?m.offsetHeight+8:0);document.documentElement.style.setProperty('--stk',h+'px')}catch(e){}}
window.addEventListener('resize',function(){stickTop()});
function roomByLab(k){var f=null;S.rooms.forEach(function(r){if(!f&&r.lab===k&&!r.merged)f=r});if(f)return f;S.rooms.forEach(function(r){if(!f&&r.lab===k&&r.merged)f=room(r.merged)});return f||roomByCode(k)}
function ipOf(v){v=String(v==null?'':v).trim();return /^\d{1,3}(\.\d{1,3}){3}$/.test(v)&&!/^(127|169\.254)\./.test(v)?v:''}
function pcqIp(d){return ipOf((d.net&&d.net.ip)||d.ip)}
function ipPrev(n,o){o=o||{};n=ipOf(n);if(n&&o.ip&&o.ip!==n)return o.ip;return o.ipOld||''}
function ipWhen(n,o,dt){o=o||{};n=ipOf(n);if(n&&o.ip&&o.ip!==n)return dt||now();return o.ipAt||''}
function ipChg(p){return p.ipOld&&p.ipOld!==p.ip?' <span class="tag warn">άλλαξε από '+esc(p.ipOld)+(p.ipAt?' ('+fd(p.ipAt)+')':'')+'</span>':''}
function vyFromInv(v){if(!v||!v.Installed)return null;var k=v.Keys;k=Array.isArray(k)?k.join(','):String(k||'');var o={v:String(v.Version||''),s:String(v.Service||'')==='Running'?1:0};if(v.Master)o.m=1;if(k)o.k=k;if(v.Location)o.loc=String(v.Location);if(v.Host)o.h=String(v.Host);if(v.Uid)o.id=String(v.Uid).replace(/[{}]/g,'').slice(0,8);return o}
function vyTxt(v){if(!v)return '';return 'Veyon '+(v.v||'')+(v.s?'':' (υπηρεσία σταματημένη)')+(v.m?' · Master':'')+(v.loc?' · τοποθεσία '+v.loc:' · εκτός καταλόγου')+(v.h?' · '+v.h:'')+(v.id?' · ID '+v.id:'')+(v.k?' · κλειδί '+v.k:' · χωρίς κλειδί')}
function roomPcName(r){if(!r)return '';if(r.pc&&r.pc!==r.code)return r.pc;var p=(r.inv&&r.inv.pcs||[]).filter(function(x){return x.disp})[0]||(r.inv&&r.inv.pcs||[])[0];return p?p.pc:(r.pc||'')}
function phStampTxt(code,pc,seat,t){return (code?'Αίθουσα '+code+' · ':'')+'ΗΥ '+(pc||'—')+(seat?' (θέση '+seat+')':'')+' · '+fdt(t)}
// προσωρινά αποθηκευμένες επιθεωρήσεις (μόνο σε αυτή τη συσκευή)
// v1.12: επίσκεψη πολλών ημερών = εγγραφή στο S.visits με open:true (συγχρονίζεται σε tablet και υπολογιστή).
// days[]: τι έγινε κάθε μέρα · base: στιγμιότυπο στο τέλος της τελευταίας ημέρας (για να βρεθεί τι άλλαξε)
function ovGet(rid){var o=null;S.visits.forEach(function(v){if(v.open&&v.roomId===rid&&(!o||String(v.mt)>String(o.mt)))o=v});return o}
function openVisits(){return S.visits.filter(function(v){return v.open&&room(v.roomId)}).sort(function(a,b){return String(a.start||a.date)<String(b.start||b.date)?-1:1})}
function vdGet(rid){return ovGet(rid)||(S.vdrafts||{})[rid]||null}
function vdDel(rid){if(S.vdrafts&&S.vdrafts[rid]){delete S.vdrafts[rid];save()}}
function vMulti(v){return !!(v&&v.start&&(v.days||[]).length&&lday(v.start)!==lday(v.date))}
function vDays(v){var m={};(v.days||[]).forEach(function(x){m[lday(x.d)]=1});return Object.keys(m).length}
function vPeriod(v){if(!v.start)return fd(v.date);var a=fd(v.start),b=fd(v.date),n=vDays(v);return (a===b?a:a+' – '+b)+(n>1?' · '+n+' ημέρες':'')}
function vSnap(v){return {items:(v.items||[]).map(function(i){return [i.k,i.s||'',i.n||'',i.v||'']}),seats:(v.seats||[]).map(function(s){return [s.n,s.pc||'',JSON.stringify(s.c||{}),s.found||'',s.done||'',(s.photos||[]).length]}),notes:v.notes||'',ph:(v.photos||[]).length}}
function vDiff(v){var b=v.base||{items:[],seats:[],notes:'',ph:0},n=vSnap(v),bi={},bs={};b.items.forEach(function(x){bi[x[0]]=JSON.stringify(x)});b.seats.forEach(function(x){bs[x[0]]=JSON.stringify(x)});
  var it=n.items.filter(function(x){return bi[x[0]]!==JSON.stringify(x)&&(bi[x[0]]||x[1]||x[2]||x[3])}).map(function(x){return x[0]});
  var se=n.seats.filter(function(x){if(bs[x[0]]===JSON.stringify(x))return false;return !!bs[x[0]]||/"(ok|warn|bad|na)"/.test(x[2])||x[3]||x[4]||x[5]}).map(function(x){return x[0]});
  return {items:it,seats:se,notes:n.notes!==b.notes,ph:Math.max(0,n.ph-b.ph)}}
// κλείνει την ημέρα: γράφει τι άλλαξε από την προηγούμενη. false αν δεν άλλαξε τίποτα
function addDay(v,when){var df=vDiff(v);if(!df.items.length&&!df.seats.length&&!df.notes&&!df.ph)return false;v.days=v.days||[];
  var day={d:when,items:[],seats:[],notes:df.notes?(v.notes||''):'',ph:df.ph};
  (v.items||[]).forEach(function(i){if(df.items.indexOf(i.k)>=0){i.at=when;day.items.push({l:i.l,s:i.s||'',n:i.n||'',v:i.v||''})}});
  (v.seats||[]).forEach(function(x){if(df.seats.indexOf(x.n)>=0){x.at=when;day.seats.push({n:x.n,pc:x.pc||'',c:clone(x.c||{}),t:seatText(x),ph:(x.photos||[]).length})}});
  v.days.push(day);v.base=vSnap(v);return true}
function dayTxt(day){var a=[];day.seats.forEach(function(x){var pr=LCK.filter(function(k){var c=x.c[k[0]];return c==='bad'||c==='warn'}).map(function(k){return STI[x.c[k[0]]]+' '+k[1]});
    var any=LCK.some(function(k){return x.c[k[0]]});a.push('Θ'+x.n+(x.pc?' '+esc(x.pc):'')+': '+[pr.length?pr.join(', '):any?'✓ εντάξει':'',x.t?esc(x.t):''].filter(function(y){return y}).join(' · '))});
  day.items.forEach(function(i){a.push((STI[i.s]||'')+' '+esc(i.l)+(i.v?' ('+esc(i.v)+')':'')+(i.n?': '+esc(i.n):''))});
  if(day.notes)a.push('Παρατηρήσεις: '+esc(day.notes));if(day.ph)a.push('📷 '+day.ph+' φωτογραφίες');return a}
function upsertVisit(v){for(var i=0;i<S.visits.length;i++)if(S.visits[i].id===v.id){S.visits[i]=v;return}S.visits.push(v)}
function visitFromDraft(d){var v=clone(d);['mkIssues','sys','sysEdit','edit','openSeat','paused','only'].forEach(function(k){delete v[k]});return touch(v)}
// αυτόματη αποθήκευση της ανοιχτής επίσκεψης (χωρίς νέα ημέρα)
function vdKeep(d){if(!d||d.edit||!d.open)return;var v=visitFromDraft(d);v.open=true;upsertVisit(v);save(true)}
// παλιές «προσωρινές αποθηκεύσεις» (v1.10, μόνο τοπικά) → ανοιχτές επισκέψεις
function vdMigrate(){var ks=Object.keys(S.vdrafts||{});ks.forEach(function(k){var d=S.vdrafts[k];if(room(k)&&!ovGet(k)){var v=visitFromDraft(d);v.open=true;v.start=d.date;v.days=[];upsertVisit(v)}delete S.vdrafts[k]});return ks.length}
A.vdResume=function(e){var rid=e.getAttribute('data-x'),d=vdGet(rid);if(!d)return;closeOverlay();go('visit',{rid:rid,kind:d.kind})};
A.vdDrop=function(e){var rid=e.getAttribute('data-x');ask('Απόρριψη της ανοιχτής επίσκεψης; Οι φθορές που άνοιξαν από αυτήν μένουν.',function(){var o=ovGet(rid);if(o)delRec('visits',o.id);vdDel(rid);render()},'Απόρριψη')};
function remItems(){var t=lday(now()),out=[],lim=new Date(Date.now()-14*864e5).toISOString();
  openVisits().forEach(function(v){out.push({ic:'📅',t:'Ανοιχτή επίσκεψη '+room(v.roomId).code+' από '+fd(v.start||v.date)+' ('+vDays(v)+' ημ.)',a:'vdResume',x:v.roomId})});
  S.issues.forEach(function(i){if(i.status==='wait'&&i.waitUntil&&i.waitUntil<=t&&room(i.roomId))out.push({ic:'📦',t:'Ήρθε το ανταλλακτικό; '+room(i.roomId).code+': '+i.title+' (αναμενόταν '+fd(i.waitUntil+'T12:00')+')',a:'issue',x:i.id})});
  S.issues.forEach(function(i){if(i.status!=='closed'&&i.status!=='wait'&&i.prio==='high'&&room(i.roomId))out.push({ic:'🚨',t:'Επείγουσα: '+room(i.roomId).code+': '+i.title+' (από '+fd(i.created)+')',a:'issue',x:i.id})});
  var old=S.issues.filter(function(i){return i.status!=='closed'&&i.status!=='wait'&&i.prio!=='high'&&i.created<lim&&room(i.roomId)}).length;if(old)out.push({ic:'🔴',t:old+' φθορές ανοιχτές πάνω από 14 ημέρες',a:'nav',x:'issues'});
  var od=overdue().length;if(od)out.push({ic:'⏰',t:od+' αίθουσες χρειάζονται επιθεώρηση',a:'nav',x:'overdue'});
  var q=(S.qrQ||[]).length;if(q)out.push({ic:'📲',t:q+' στοιχεία ΗΥ από QR περιμένουν ανέβασμα στο cloud',a:'nav',x:'setCloud'});
  return out}
function showRemind(force){var l=remItems();if(!l.length){if(force)toast('✓ Δεν υπάρχουν υπενθυμίσεις');return}
  overlay('<h3>🔔 Σήμερα, '+fd(now())+'</h3><div class="list">'+l.slice(0,12).map(function(x){return '<div class="it click" data-a="remGo" data-x="'+x.a+'|'+esc(x.x)+'"><span class="ic">'+x.ic+'</span><div class="bd"><div class="tt" style="font-size:15px">'+esc(x.t)+'</div></div></div>'}).join('')+'</div>'+(l.length>12?'<p class="muted">… και άλλες '+(l.length-12)+'</p>':'')+'<div class="btns"><button class="btn ok" data-a="remOk">✓ Εντάξει για σήμερα</button></div>')}
A.remGo=function(e){var p=e.getAttribute('data-x').split('|'),b=document.createElement('button');b.setAttribute('data-x',p[1]);closeOverlay();try{localStorage.setItem('ci_rem',lday(now()))}catch(x){}if(p[0]==='nav')go(p[1]);else if(A[p[0]])A[p[0]](b)};
A.remOk=function(){try{localStorage.setItem('ci_rem',lday(now()))}catch(x){}closeOverlay()};
A.remShow=function(){showRemind(true)};
function remindAuto(){var k='';try{k=localStorage.getItem('ci_rem')||''}catch(x){}if(k!==lday(now())&&STACK.length===1&&!$('#ov'))showRemind(false)}
function vdCard(r){var d=vdGet(r.id);if(!d)return '';var n=d.items.filter(function(i){return i.s}).length,sn=(d.seats||[]).filter(function(x){return LCK.some(function(k){return x.c[k[0]]})||seatHas(x)}).length;
  return '<div class="card" style="border-left:8px solid var(--warn)"><b>📅 '+(d.kind==='extra'?'Έκτακτη επίσκεψη':'Επιθεώρηση')+' σε εξέλιξη</b><div class="muted">Από '+fd(d.start||d.date)+' · '+vDays(d)+' ημέρες εργασίας · τελευταία αλλαγή '+fdt(d.mt||d.paused)+' · '+n+'/'+d.items.length+' έλεγχοι'+(d.seats?' · '+sn+'/'+d.seats.length+' ΗΥ':'')+((d.photos||[]).length?' · '+d.photos.length+' φωτ.':'')+'</div><div class="btns"><button class="btn ok" data-a="vdResume" data-x="'+r.id+'">▶ Συνέχεια</button>'+(d.open?'<button class="btn sec" data-a="visitReport" data-x="'+d.id+'">📄 Προσωρινή αναφορά</button>':'')+'<button class="btn sec" data-a="vdDrop" data-x="'+r.id+'">Απόρριψη</button></div></div>'}
V.openList=function(){var l=openVisits().sort(function(a,b){return String(b.mt||'')>String(a.mt||'')?1:-1});
  return {title:'Επισκέψεις σε εξέλιξη',html:l.length?'<p class="muted">Επισκέψεις που αποθηκεύτηκαν με «📅 Αποθήκευση ημέρας» και δεν έχουν ολοκληρωθεί. Φαίνονται σε tablet και υπολογιστή.</p>'+l.map(function(v){return vdCard(room(v.roomId)).replace('<b>📅 ','<b>📅 '+esc(rlabel(room(v.roomId)))+' · ')}).join(''):'<div class="empty">Δεν υπάρχουν επισκέψεις σε εξέλιξη. 👍</div>'}};
function vdHome(){var l=openVisits();if(!l.length)return '';return '<div class="card" style="border-left:8px solid var(--warn)"><b>📅 Επισκέψεις σε εξέλιξη</b><div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">'+l.map(function(v){return '<button class="btn sm" data-a="vdResume" data-x="'+v.roomId+'">▶ '+esc(room(v.roomId).code)+' <span style="opacity:.75;font-weight:400">από '+fd(v.start||v.date)+' · '+vDays(v)+' ημ.</span></button>'}).join('')+'</div></div>'}
// εργαστήρια: τοποθέτηση σε κτήριο/όροφο/αίθουσα και ενσωμάτωση σε υπάρχουσα αίθουσα
function labCard(r){if(!isLab(r))return '';var placed=!!codeLoc(r.code)||(r.floor&&r.floor!=='—');return '<div class="card"'+(placed?'':' style="border-left:8px solid var(--warn)"')+'><div class="row"><div class="grow"><b>🧪 Εργαστήριο · '+r.seats+' θέσεις</b><div class="muted">'+(placed?BLD[r.b].n+' · '+flLbl(r.floor||'—')+' · αίθουσα '+esc(r.code):'Δεν έχει τοποθετηθεί σε όροφο και αίθουσα.')+'</div></div><button class="btn sm'+(placed?' sec':'')+'" data-a="labPlace" data-x="'+r.id+'">📍 Τοποθέτηση</button></div></div>'}
A.labPlace=function(e){var r=room(e.getAttribute('data-x'));if(!r)return;var bo=BORD.map(function(b){return '<option value="'+b+'"'+(r.b===b?' selected':'')+'>'+BLD[b].n+'</option>'}).join('');
  var fo=FLOPT.filter(Boolean).map(function(x){return '<option value="'+esc(x)+'"'+(r.floor===x?' selected':'')+'>'+flLbl(x)+'</option>'}).join('');
  var dl=roomsSorted(S.rooms.filter(function(x){return x.id!==r.id&&x.active&&!x.merged&&!isLab(x)})).map(function(x){return '<option value="'+esc(x.code)+'">'+esc(rlabel(x))+'</option>'}).join('');
  overlay('<h3>📍 Τοποθέτηση: '+esc(r.name||r.code)+'</h3><label class="f">Κτήριο</label><select class="in" id="lpB">'+bo+'</select><label class="f">Όροφος</label><select class="in" id="lpF">'+fo+'</select><label class="f">Αίθουσα (κωδικός, π.χ. Δ001)</label><input class="in" id="lpC" list="lpL" value="'+esc(codeLoc(r.code)?r.code:'')+'" autocapitalize="characters" autocomplete="off"><datalist id="lpL">'+dl+'</datalist><p class="muted">Αν η αίθουσα υπάρχει ήδη, το εργαστήριο ενσωματώνεται σε αυτήν: θέσεις, ΗΥ, επιθεωρήσεις, εργασίες, φθορές και φωτογραφίες μεταφέρονται εκεί. Το όνομα «'+esc(r.name||r.code)+'» μένει ως περιγραφή.</p><div class="btns"><button class="btn ok" data-a="labPlaceSave" data-x="'+r.id+'">💾 Αποθήκευση</button><button class="btn sec" data-a="ovClose">Άκυρο</button></div>');
  var c=$('#lpC');c.oninput=function(){var l=codeLoc(c.value);if(l){$('#lpB').value=l.b;if(l.floor)$('#lpF').value=l.floor}}};
A.labPlaceSave=function(e){var r=room(e.getAttribute('data-x'));if(!r)return;var b=$('#lpB').value,f=$('#lpF').value,c=String($('#lpC').value||'').trim().toUpperCase().replace(/^D/,'Δ').replace(/^G/,'Γ').replace(/^L/,'Λ').replace(/^N/,'Ν');
  if(!c){toast('Γράψε τον κωδικό της αίθουσας');return}var dst=null;S.rooms.forEach(function(x){if(!dst&&x.id!==r.id&&!x.merged&&x.code.toUpperCase()===c)dst=x});
  if(dst){closeOverlay();ask('Ενσωμάτωση του «'+esc(r.name||r.code)+'» στην αίθουσα '+esc(dst.code)+';',function(){mergeRooms(r,dst,b,f);toast('🔗 Ενσωματώθηκε στην '+dst.code,3500);STACK[STACK.length-1]={v:'room',a:{id:dst.id}};render()},'Ενσωμάτωση');return}
  r.code=c;r.b=b;r.floor=f;var l=codeLoc(c);r.locLock=!(l&&l.b===b&&l.floor===f);touch(r);save();closeOverlay();toast('📍 '+c+' · '+BLD[b].n+' · '+flLbl(f));render()};
function mergeRooms(src,dst,b,f){if(b){dst.b=b}if(f){dst.floor=f}var l=codeLoc(dst.code);dst.locLock=!(l&&l.b===dst.b&&l.floor===dst.floor);
  dst.seats=Math.max(dst.seats||0,src.seats||0);dst.seatsUser=true;if(src.lab)dst.lab=src.lab;if(!dst.name)dst.name=src.name;['iiyama','kb','mouse','speakers','camera','other'].forEach(function(k){if(!dst[k]&&src[k])dst[k]=src[k]});
  if(src.notes)dst.notes=(dst.notes?dst.notes+'\n':'')+src.notes;if(!dst.pc||dst.pc===dst.code)dst.pc=src.pc&&src.pc!==src.code?src.pc:dst.pc;
  if(src.inv&&src.inv.pcs){dst.inv=dst.inv||{pcs:[]};src.inv.pcs.forEach(function(p){var ex=null;dst.inv.pcs.forEach(function(q){if(q.pc.toUpperCase()===p.pc.toUpperCase())ex=q});if(!ex)dst.inv.pcs.push(p);else if(String(p.date)>String(ex.date))dst.inv.pcs[dst.inv.pcs.indexOf(ex)]=p});if(String(src.inv.date||'')>String(dst.inv.date||''))dst.inv.date=src.inv.date}
  (src.programs||[]).forEach(function(p){if(!(dst.programs||[]).some(function(q){return q.name===p.name})){dst.programs=dst.programs||[];dst.programs.push(p)}});
  if(src.sys&&!(dst.sys&&dst.sys.ok))dst.sys=src.sys;if(src.mir&&(!dst.mir||String(src.mir.at)>String(dst.mir.at)))dst.mir=src.mir;
  ['visits','tasks','issues'].forEach(function(k){S[k].forEach(function(o){if(o.roomId===src.id){o.roomId=dst.id;touch(o)}})});
  if(S.vdrafts&&S.vdrafts[src.id]){if(!S.vdrafts[dst.id]){S.vdrafts[dst.id]=S.vdrafts[src.id];S.vdrafts[dst.id].roomId=dst.id}delete S.vdrafts[src.id]}
  phAll().then(function(all){all.forEach(function(p){if(p.roomId===src.id){p.roomId=dst.id;p.code=dst.code;phPut(p.id,p)}})});
  src.active=false;src.merged=dst.id;src.seats=0;touch(src);touch(dst);save()}
// v1.13: διπλές αίθουσες. Κάθε νέα συσκευή έφτιαχνε τις αρχικές αίθουσες με δικά της id, οπότε μετά τον συγχρονισμό εμφανίζονταν δύο φορές.
// Ίδιος κωδικός (Δ/D, Γ/G, Λ/L, Ν/N θεωρούνται ίδια) ή ίδιο εργαστήριο = μία αίθουσα. Ο κανόνας επιλογής είναι ίδιος σε όλες τις συσκευές, ώστε να συμφωνούν.
var CKM={D:'Δ',G:'Γ',L:'Λ',N:'Ν',A:'Α',B:'Β',E:'Ε',Z:'Ζ',H:'Η',I:'Ι',K:'Κ',M:'Μ',O:'Ο',P:'Ρ',T:'Τ',Y:'Υ',X:'Χ'};
function ckey(c){c=String(c||'').trim().toUpperCase().replace(/[\s\-_.]/g,'');if(/^[A-ZΑ-Ω]\d/.test(c)&&CKM[c.charAt(0)])c=CKM[c.charAt(0)]+c.slice(1);return c}
function dupKey(r){return r.lab?'lab:'+r.lab:(ckey(r.code)?'c:'+ckey(r.code):'')}
function dupBest(l){return l.slice().sort(function(a,b){var pa=a.lab&&a.code!==a.lab?0:1,pb=b.lab&&b.code!==b.lab?0:1;return (b.active?1:0)-(a.active?1:0)||pa-pb||(a.id<b.id?-1:a.id>b.id?1:0)})[0]}
function dedupeRooms(){var g={},out=[];S.rooms.forEach(function(r){if(r.merged)return;var k=dupKey(r);if(!k)return;(g[k]=g[k]||[]).push(r)});
  Object.keys(g).forEach(function(k){var l=g[k];if(l.length<2)return;var dst=dupBest(l);l.forEach(function(src){if(src===dst)return;
    var keep={locLock:dst.locLock,seatsUser:dst.seatsUser,b:dst.b,floor:dst.floor};mergeRooms(src,dst);if(!isLab(dst)){dst.locLock=keep.locLock;dst.seatsUser=keep.seatsUser}dst.b=keep.b;dst.floor=keep.floor;out.push(src.code+' → '+dst.code)})});
  return out}
A.dedupe=function(){var o=dedupeRooms();if(o.length){save();overlay('<h3>🧹 Ενώθηκαν '+o.length+' διπλές αίθουσες</h3><div class="muted" style="max-height:40vh;overflow:auto">'+o.map(esc).join('<br>')+'</div><p class="muted">Επιθεωρήσεις, εργασίες, φθορές, φωτογραφίες και ΗΥ μεταφέρθηκαν στην αίθουσα που έμεινε. Η αλλαγή περνά και στις άλλες συσκευές με τον συγχρονισμό.</p><div class="btns"><button class="btn" data-a="ovClose">OK</button></div>');if(S.settings.cloudUrl)syncNow(true)}else toast('✓ Δεν βρέθηκαν διπλές αίθουσες')};
// επαναλαμβανόμενες φθορές: ίδια βλάβη ≥3 φορές στην ίδια αίθουσα σε 12 μήνες
function issKey(i){var t=String(i.equip||i.title||'').replace(/^Θέση\s*\d+\s*:\s*/i,'').split(/[:—–(]/)[0].toLowerCase().replace(/[^a-zα-ωάέήίόύώϊϋΐΰ0-9 ]/g,' ').replace(/\s+/g,' ').trim();return t.split(' ').slice(0,3).join(' ')}
function recurring(flt){var lim=new Date(Date.now()-365*864e5).toISOString(),g={};S.issues.forEach(function(i){if(!i.created||i.created<lim||(flt&&!flt(i))||!room(i.roomId))return;var k=issKey(i);if(!k)return;var key=i.roomId+'|'+k;if(!g[key])g[key]={roomId:i.roomId,label:String(i.equip||i.title).replace(/^Θέση\s*\d+\s*:\s*/i,'').split(/[—(]/)[0].trim(),n:0,dates:[],ids:[]};g[key].n++;g[key].dates.push(i.created);g[key].ids.push(i.id)});
  return Object.keys(g).map(function(k){return g[k]}).filter(function(x){return x.n>=3}).sort(function(a,b){return b.n-a.n})}
V.recur=function(){var l=recurring();return {title:'Επαναλαμβανόμενες φθορές',html:'<p class="muted">Ίδια βλάβη 3 ή περισσότερες φορές στην ίδια αίθουσα τους τελευταίους 12 μήνες. Πιθανόν χρειάζεται αντικατάσταση αντί για νέα επισκευή.</p>'+(l.length?'<div class="list">'+l.map(function(g){var r=room(g.roomId);return '<div class="it click" data-a="room" data-x="'+r.id+'"><span class="ic">🔁</span><div class="bd"><div class="tt">'+esc(rlabel(r))+' · '+esc(g.label)+' · <b>'+g.n+'×</b></div><div class="ss">'+g.dates.map(fd).join(', ')+'</div></div></div>'}).join('')+'</div>':'<div class="empty">Δεν υπάρχουν επαναλαμβανόμενες φθορές. 👍</div>')}};
window.__CI={anagEnc:anagEnc,anagDec:anagDec,allPcs:allPcs,mirParse:mirParse,mirExport:mirExport,mirRooms:mirRooms,visIss:visIss,dedupeRooms:dedupeRooms,ckey:ckey,newRoom:newRoom,remItems:remItems,ovGet:ovGet,openVisits:openVisits,evGroups:evGroups,vdMigrate:vdMigrate,qAdd:qAdd,cur:cur,pcqDiff:pcqDiff,get vdrafts(){return S.vdrafts},mergeRooms:mergeRooms,recurring:recurring,roomByLab:roomByLab,get S(){return S},pcqFeed:pcqFeed,pcqDecode:pcqDecode,get pcqParts(){return pcqParts},flushQr:flushQr,save:save,codeLoc:codeLoc,wk:wk,labOfPc:labOfPc,sysGuess:sysGuess,sysOf:sysOf,monthReport:monthReport,go:go,A:A,importInventory:importInventory,invParse:invParse,invImportRecs:invImportRecs,invCloud:invCloud,roomFindings:roomFindings,importRoomsText:importRoomsText,mergeState:mergeState,buildReport:buildReport,render:render};
})();
