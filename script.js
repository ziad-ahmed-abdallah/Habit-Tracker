// Habit tracker. Data is saved in localStorage (keys below).
var KEY='zht-data.v1', TKEY='zht-theme.v1';
var MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
function mk(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
function dim(k){var p=k.split('-').map(Number);return new Date(p[0],p[1],0).getDate()}
function ml(k){var p=k.split('-').map(Number);return MONTHS[p[1]-1]+' '+p[0]}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var data;try{data=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!data||!data.habits)data={monthKey:mk(),habits:[]};
var theme=localStorage.getItem(TKEY)||'light';
var periodText='',confirmDel='',confirmReset=false,notif='',fired={};
function save(){localStorage.setItem(KEY,JSON.stringify(data))}
function render(){
  var oldScroll=document.querySelector('.scroll'),sl=oldScroll?oldScroll.scrollLeft:0,sy=window.scrollY;
  document.documentElement.setAttribute('data-theme',theme);
  var key=data.monthKey||mk(),days=dim(key),cur=key===mk(),today=cur?new Date().getDate():0;
  var elapsed=cur?today:(key<mk()?days:0);
  var keepName=(document.getElementById('hn')||{}).value||'',keepTime=(document.getElementById('ht')||{}).value||'';
  var moon='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var sun='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var h='<div class="head"><h1>Welcome Ziad Mahmoud</h1><button class="theme" onclick="toggleTheme()" aria-label="Switch mode">'+(theme==='dark'?sun:moon)+'</button></div>';
  h+='<section><div class="add"><label class="field"><span>Habit</span><input id="hn" type="text" value="'+esc(keepName)+'" onkeydown="if(event.key===\'Enter\')addHabit()"></label><label class="field time"><span>Time</span><input id="ht" type="time" value="'+esc(keepTime)+'"></label><button class="btn primary" onclick="addHabit()">Add</button></div></section>';
  h+='<section><h2>'+ml(key)+'</h2>';
  if(data.habits.length){
    h+='<div class="scroll"><table><thead><tr><th class="name">Habit</th>';
    for(var d=1;d<=days;d++)h+='<th class="'+(d===today?'today':'')+'">'+d+'</th>';
    h+='<th></th></tr></thead><tbody>';
    data.habits.forEach(function(x){
      h+='<tr><th class="name"><span class="hn">'+esc(x.name)+'</span>'+(x.time?'<span class="ht">'+esc(x.time)+'</span>':'');
      h+='</th>';
      for(var d=1;d<=days;d++)h+='<td class="'+(d===today?'today':'')+'"><input type="checkbox" '+(x.checks.indexOf(d)>=0?'checked ':'')+(d>elapsed?'disabled ':'')+'onchange="tog(\''+x.id+'\','+d+')"></td>';
      h+='<td class="actions">';
      if(confirmDel===x.id)h+='<span class="confirm"><span class="sure">Are you sure?</span><button class="btn dangerfill small" onclick="del(\''+x.id+'\')">Yes</button><button class="btn small" onclick="confirmDel=\'\';render()">No</button></span>';
      else h+='<button class="btn danger small" onclick="confirmDel=\''+x.id+'\';render()">Delete</button>';
      h+='</td>';
      h+='</tr>';
    });
    h+='</tbody></table></div>';
  }
  h+='</section><section><button class="btn" onclick="enableNotif()">Notification</button>';
  if(notif)h+='<p class="note">'+notif+'</p>';
  var now=new Date(),nm=now.getHours()*60+now.getMinutes();
  var due=cur?data.habits.filter(function(x){if(!x.time||x.checks.indexOf(today)>=0)return false;var p=x.time.split(':').map(Number);return p[0]*60+p[1]<=nm}):[];
  if(due.length)h+='<p class="due">Due now: '+due.map(function(x){return esc(x.name)}).join(', ')+'</p>';
  h+='</section><section><h2>Results</h2>';
  h+='<label class="field period"><span>Last days (empty = whole month)</span><input id="pd" type="number" inputmode="numeric" min="1" max="'+days+'" placeholder="'+days+'" value="'+esc(periodText)+'" oninput="setPeriod(this.value)"></label>';
  var wanted=Math.floor(Number(periodText)),rs=1,re=days;
  if(wanted>=1&&wanted<days){
    if(cur){re=today;rs=Math.max(1,today-wanted+1)}
    else rs=days-wanted+1;
  }
  var len=wanted>=1?Math.min(wanted,days):days;
  if(data.habits.length){
    var tot=0;
    data.habits.forEach(function(x){var n=x.checks.filter(function(d){return d>=rs&&d<=re}).length;tot+=n;var p=Math.round(n/len*100);
      h+='<div class="stat"><span class="sn">'+esc(x.name)+'</span><span class="bar"><span class="fill" style="width:'+p+'%"></span></span><span class="sv">'+n+' of '+len+' days ('+p+'%)</span></div>'});
    var poss=data.habits.length*len,op=Math.round(tot/poss*100);
    h+='<div class="stat all"><span class="sn">All</span><span class="bar"><span class="fill" style="width:'+op+'%"></span></span><span class="sv">'+tot+' of '+poss+' ('+op+'%)</span></div>';
  }
  h+='</section><section>';
  if(!confirmReset)h+='<button class="btn danger" onclick="confirmReset=true;render()">Reset</button>';
  else h+='<p class="note">Are you sure? This clears all checks.</p><div class="row"><button class="btn dangerfill" onclick="resetAll()">Yes, reset</button><button class="btn" onclick="confirmReset=false;render()">Cancel</button></div>';
  h+='</section>';
  document.getElementById('app').innerHTML=h;
  var ns=document.querySelector('.scroll');if(ns)ns.scrollLeft=sl;
  window.scrollTo(0,sy);
}
function setPeriod(v){periodText=v.replace(/[^0-9]/g,'').slice(0,2);render();var e=document.getElementById('pd');e.focus();e.setSelectionRange(e.value.length,e.value.length)}
function toggleTheme(){theme=theme==='dark'?'light':'dark';localStorage.setItem(TKEY,theme);render()}
function addHabit(){var n=document.getElementById('hn').value.trim();if(!n)return;
  data.habits.push({id:'h'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),name:n,time:document.getElementById('ht').value,checks:[]});
  document.getElementById('hn').value='';document.getElementById('ht').value='';save();render()}
function tog(id,d){data.habits.forEach(function(x){if(x.id!==id)return;var i=x.checks.indexOf(d);if(i>=0)x.checks.splice(i,1);else{x.checks.push(d);x.checks.sort(function(a,b){return a-b})}});save();render()}
function del(id){data.habits=data.habits.filter(function(x){return x.id!==id});confirmDel='';save();render()}
function resetAll(){data={monthKey:mk(),habits:data.habits.map(function(x){return{id:x.id,name:x.name,time:x.time,checks:[]}})};confirmReset=false;save();render()}
function enableNotif(){
  if(typeof Notification==='undefined'){notif='Notifications do not work in this browser.';render();return}
  Notification.requestPermission().then(function(p){notif=p==='granted'?'Notifications are on. The page must be open.':'Notifications are blocked.';render()}).catch(function(){notif='Notifications do not work here.';render()});
}
setInterval(function(){
  if(typeof Notification==='undefined'||Notification.permission!=='granted'||data.monthKey!==mk())return;
  var n=new Date(),hm=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');
  data.habits.forEach(function(x){if(!x.time||x.time!==hm||x.checks.indexOf(n.getDate())>=0)return;var k=x.id+n.toDateString();if(fired[k])return;fired[k]=1;try{new Notification('Did you do it?',{body:x.name})}catch(e){}});
},30000);
render();
