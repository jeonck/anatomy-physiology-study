(function(){
'use strict';
var UNITS={
 1:['유닛 1','신체의 조직 수준','Levels of Organization'],
 2:['유닛 2','지지와 운동','Support and Movement'],
 3:['유닛 3','조절·통합·제어','Regulation, Integration, and Control'],
 4:['유닛 4','체액과 수송','Fluids and Transport'],
 5:['유닛 5','에너지·유지·환경과의 교환','Energy, Maintenance, and Environmental Exchange'],
 6:['유닛 6','인간 발생과 생명의 연속성','Human Development and the Continuity of Life']
};
var INTERVALS=[0,1,3,7,14,30];
var CONF={1:{l:'찍었다',p:.33},2:{l:'반반',p:.66},3:{l:'확신',p:.95}};
var JOL={1:{l:'모르겠다',p:.2},2:{l:'애매하다',p:.55},3:{l:'알겠다',p:.9}};
var BASE='https://openstax.org/books/anatomy-and-physiology-2e/pages/';
var KEY='apstudy.v1';

var $=function(s,el){return (el||document).querySelector(s)};
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var shuffle=function(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a};
var pct=function(x){return Math.round(x*100)};
var app=$('#app');

AP.chapters.sort(function(a,b){return a.id-b.id});
var CH={};AP.chapters.forEach(function(c){CH[c.id]=c});

/* ---------- storage ---------- */
function def(){return {cards:{},qlog:[],jol:[],recall:[],read:{},days:[],wrong:{},dir:'t2d',last:null}}
function load(){try{var o=JSON.parse(localStorage.getItem(KEY)||'{}');var d=def();for(var k in d){if(o[k]!==undefined)d[k]=o[k]}return d}catch(e){return def()}}
var S=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function dayStr(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function touch(){var t=dayStr();if(S.days.indexOf(t)<0)S.days.push(t);save()}
function streak(){var n=0,d=new Date();if(S.days.indexOf(dayStr(d))<0)d.setDate(d.getDate()-1);while(S.days.indexOf(dayStr(d))>=0){n++;d.setDate(d.getDate()-1)}return n}
function dueTs(days){var d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+days);return d.getTime()}

/* ---------- cards ---------- */
var _cards=null;
function allCards(){
 if(_cards)return _cards;_cards=[];
 AP.chapters.forEach(function(c){c.terms.forEach(function(t,i){_cards.push({id:c.id+':'+i,ch:c.id,f:t[0],b:t[1]})})});
 AP.roots.forEach(function(r,i){_cards.push({id:'0:'+i,ch:0,f:r[0],b:r[1]})});
 return _cards;
}
function isDue(c){var s=S.cards[c.id];return !!s&&s.due<=Date.now()}
function isNew(c){return !S.cards[c.id]}
function deckCards(scope){
 var a=allCards();
 if(scope==='all')return a;
 if(scope==='due')return a.filter(isDue);
 return a.filter(function(c){return String(c.ch)===String(scope)});
}
function chMastery(id){
 var cs=deckCards(id);if(!cs.length)return 0;
 var m=cs.filter(function(c){var s=S.cards[c.id];return s&&s.box>=3}).length;
 return m/cs.length;
}
function chTitle(id){return id===0?'의학용어 어근':('Ch.'+id+' '+CH[id].ko)}

/* ---------- router ---------- */
var CS=null,QS=null,RS=null;
function route(){
 var p=(location.hash||'#/home').split('/');var page=p[1]||'home',arg=p[2];
 document.querySelectorAll('#nav a').forEach(function(a){a.classList.toggle('on',a.dataset.p===page)});
 var f={home:home,learn:learn,cards:cards,quiz:quiz,recall:recall,mnem:mnem,stats:stats}[page]||home;
 f(arg);window.scrollTo(0,0);
}
window.addEventListener('hashchange',function(){CS=null;QS=null;RS=null;route()});
function go(h){if(location.hash===h)route();else location.hash=h}

/* ---------- home ---------- */
function home(){
 var cs=allCards(),due=cs.filter(isDue).length,nw=cs.filter(isNew).length;
 var read=Object.keys(S.read).length,qn=S.qlog.length;
 var last=S.last&&CH[S.last]?'<a class="btn" href="#/learn/'+S.last+'">이어서: Ch.'+S.last+' '+esc(CH[S.last].ko)+'</a>':'';
 app.innerHTML='<h1>읽고 끝내지 말고, 꺼내 보며 공부하기</h1>'+
 '<p class="sub">OpenStax <em>Anatomy and Physiology 2e</em>의 28개 챕터를 직관 → 인출 → 점검 순서로 공부합니다. 핵심은 “내가 안다고 느끼는 것”과 “실제로 아는 것”의 차이를 줄이는 것입니다.</p>'+
 '<div class="grid">'+
 '<div class="card stat"><div class="big">'+due+'</div>오늘 복습할 카드</div>'+
 '<div class="card stat"><div class="big">'+streak()+'일</div>연속 학습</div>'+
 '<div class="card stat"><div class="big">'+read+'/'+AP.chapters.length+'</div>읽은 챕터</div>'+
 '<div class="card stat"><div class="big">'+qn+'</div>푼 퀴즈 문항</div></div>'+
 '<h2>오늘의 추천 루틴 (약 30분)</h2><div class="card"><ol style="margin:0;padding-left:20px">'+
 '<li><b>복습 카드 먼저</b> — 어제까지 배운 것부터 꺼내 봅니다. <a href="#/cards">카드 시작 ('+due+'장 대기, 새 카드 '+nw+'장)</a></li>'+
 '<li><b>새 챕터 읽기</b> — 직관 비유 → 핵심 포인트 순서로 10분. <a href="#/learn">교재 보기</a></li>'+
 '<li><b>백지 복습</b> — 책 덮고 아는 것을 써 봅니다. <a href="#/recall">백지복습</a></li>'+
 '<li><b>확신도 퀴즈</b> — 답과 함께 “얼마나 확신하는지” 표시. <a href="#/quiz">퀴즈</a></li>'+
 '<li><b>내 기록 확인</b> — 착각한 곳(확신했는데 틀림)만 골라 내일 다시. <a href="#/stats">내 기록</a></li></ol>'+
 '<div class="row" style="margin-top:10px">'+last+'</div></div>'+
 '<h2>이 앱이 쓰는 학습 원리</h2><div class="grid">'+
 principle('🎯 인출 연습','읽기보다 “떠올리기”가 오래 남습니다. 카드는 답을 보기 전에 먼저 떠올리게 합니다.')+
 principle('📆 간격 반복','1·3·7·14·30일 간격으로 카드가 다시 나타납니다. 틀리면 처음부터.')+
 principle('🧭 확신도 보정','정답과 함께 확신도를 기록해 과신(확신했는데 오답)을 찾아냅니다.')+
 principle('📝 백지 복습','예측 점수 → 직접 쓰기 → 채점. 예측과 실제의 차이가 메타인지입니다.')+
 principle('🧩 직관·기억술','먼저 비유로 큰 그림, 이후 연상·두문자·어근으로 세부를 붙입니다.')+
 principle('🔀 섞어 풀기','전체 퀴즈는 챕터를 섞어서 출제해 “어느 단원인지” 힌트 없이 구별하게 합니다.')+
 '</div>';
}
function principle(t,d){return '<div class="card"><b>'+t+'</b><div class="small">'+d+'</div></div>'}

/* ---------- learn ---------- */
function learn(arg){
 if(arg&&CH[arg])return chapter(+arg);
 var q=(S._q||'');
 var h='<h1>교재 — 챕터별 학습</h1><p class="sub">각 챕터는 <b>직관 한 줄 → 섹션별 핵심 → 용어 → 기억술</b> 순서입니다. 자세한 원문과 그림은 OpenStax에서 확인하세요.</p>'+
 '<input type="search" id="q" placeholder="용어 검색 (예: 항상성, 시냅스, nephron)" value="'+esc(q)+'">'+
 '<div id="res"></div><div id="list"></div>';
 app.innerHTML=h;
 var render=function(){
  var v=$('#q').value.trim().toLowerCase();S._q=v;var out='';
  if(v){
   var hits=[];AP.chapters.forEach(function(c){c.terms.forEach(function(t){if((t[0]+' '+t[1]).toLowerCase().indexOf(v)>=0)hits.push([c,t])})});
   AP.roots.forEach(function(t){if((t[0]+' '+t[1]).toLowerCase().indexOf(v)>=0)hits.push([null,t])});
   out='<div class="card"><b>검색 결과 '+hits.length+'건</b>'+hits.slice(0,40).map(function(x){return '<div style="margin-top:8px"><b>'+esc(x[1][0])+'</b> <span class="pill b">'+(x[0]?'Ch.'+x[0].id:'어근')+'</span><div class="small">'+esc(x[1][1])+'</div></div>'}).join('')+'</div>';
  }
  $('#res').innerHTML=out;
  var l='';
  for(var u=1;u<=6;u++){
   l+='<h2>'+UNITS[u][0]+' · '+UNITS[u][1]+' <span class="small">'+UNITS[u][2]+'</span></h2><div class="grid">';
   AP.chapters.filter(function(c){return c.unit===u}).forEach(function(c){
    var m=chMastery(c.id);
    l+='<a class="card" style="text-decoration:none;color:inherit" href="#/learn/'+c.id+'"><div class="row"><span class="pill">Ch.'+c.id+'</span>'+(S.read[c.id]?'<span class="pill g">읽음</span>':'')+'</div><div style="font-weight:700;margin:6px 0 2px">'+esc(c.ko)+'</div><div class="small">'+esc(c.en)+'</div><div class="bar g" style="margin-top:8px"><i style="width:'+pct(m)+'%"></i></div><div class="small">카드 숙달 '+pct(m)+'%</div></a>';
   });
   l+='</div>';
  }
  $('#list').innerHTML=l;
 };
 $('#q').addEventListener('input',render);render();
}
function chapter(id){
 var c=CH[id];S.last=id;save();
 var prev=CH[id-1],next=CH[id+1];
 var h='<div class="row"><a class="btn sm" href="#/learn">← 목차</a>'+(prev?'<a class="btn sm" href="#/learn/'+(id-1)+'">이전</a>':'')+(next?'<a class="btn sm" href="#/learn/'+(id+1)+'">다음</a>':'')+'</div>'+
 '<h1>Ch.'+c.id+' '+esc(c.ko)+'</h1><p class="sub">'+esc(c.en)+' · '+UNITS[c.unit][0]+' '+UNITS[c.unit][1]+'</p>'+
 '<div class="callout pri"><b>먼저 직관 한 줄</b><br>'+esc(c.hook)+'</div>'+
 '<div class="callout warn"><b>읽기 전에 30초:</b> 이 챕터 제목만 보고 “이미 아는 것”을 머릿속으로 3가지 떠올려 보세요. 틀려도 괜찮습니다. 그 시도가 이후 기억을 강화합니다.</div>';
 c.sections.forEach(function(s,i){
  h+='<details class="sec" '+(i<2?'open':'')+'><summary>'+esc(s.n)+' '+esc(s.ko)+' <span class="small">'+esc(s.en)+'</span></summary>'+
  (s.an?'<div class="callout"><b>비유</b> '+esc(s.an)+'</div>':'')+
  '<ul class="pts">'+s.pts.map(function(p){return '<li>'+esc(p)+'</li>'}).join('')+'</ul></details>';
 });
 h+='<h2>핵심 용어 ('+c.terms.length+')</h2><div class="card"><table><tr><th style="width:34%">용어</th><th>뜻</th></tr>'+c.terms.map(function(t){return '<tr><td><b>'+esc(t[0])+'</b></td><td>'+esc(t[1])+'</td></tr>'}).join('')+'</table></div>';
 h+='<h2>기억술</h2>'+c.mnem.map(function(m){return '<div class="callout ok"><b>'+esc(m[0])+'</b><br>'+esc(m[1])+'</div>'}).join('');
 h+='<h2>이제 꺼내 보기</h2><div class="row">'+
 '<button class="btn pri" data-act="goCards" data-v="'+id+'">이 챕터 카드 학습</button>'+
 '<button class="btn pri" data-act="goQuiz" data-v="'+id+'">이 챕터 퀴즈</button>'+
 '<button class="btn" data-act="goRecall" data-v="'+id+'">백지 복습</button>'+
 '<button class="btn ok" data-act="markRead" data-v="'+id+'">'+(S.read[id]?'읽음 표시 해제':'읽음 표시')+'</button>'+
 '<a class="btn" target="_blank" rel="noopener" href="'+BASE+id+'-introduction">OpenStax 원문 ↗</a></div>';
 app.innerHTML=h;
}

/* ---------- cards ---------- */
function cards(arg){
 if(!CS){
  var scope=arg||S._scope||'due';
  var a=allCards(),due=a.filter(isDue).length,nw=a.filter(isNew).length;
  var opts='<option value="due">오늘 복습할 카드 (전체)</option><option value="all">전체 덱</option><option value="0">의학용어 어근</option>';
  AP.chapters.forEach(function(c){opts+='<option value="'+c.id+'">Ch.'+c.id+' '+esc(c.ko)+'</option>'});
  app.innerHTML='<h1>플래시카드 — 간격 반복 + 예측</h1>'+
  '<p class="sub">카드를 보고 <b>먼저 떠올린 뒤</b> “알겠다/애매/모르겠다”를 예측하세요. 답을 확인한 다음 실제 결과를 고르면, 예측과 실제의 차이가 기록됩니다.</p>'+
  '<div class="card"><div class="row"><label>덱 <select id="scope">'+opts+'</select></label>'+
  '<label>방향 <select id="dir"><option value="t2d">용어 → 뜻</option><option value="d2t">뜻 → 용어</option></select></label>'+
  '<label class="row"><input type="checkbox" id="cram"> 예정 아닌 카드도 포함(벼락치기)</label></div>'+
  '<p class="small">전체 대기 '+due+'장 · 아직 안 본 카드 '+nw+'장 (한 세션에 새 카드 최대 10장)</p>'+
  '<button class="btn pri" data-act="startCards">시작</button></div>';
  $('#scope').value=scope;$('#dir').value=S.dir||'t2d';
  return;
 }
 if(CS.i>=CS.q.length)return cardsDone();
 var c=CS.q[CS.i],t2d=(S.dir||'t2d')==='t2d',front=t2d?c.f:c.b,back=t2d?c.b:c.f;
 var h='<div class="row"><span class="pill">'+(CS.i+1)+' / '+CS.q.length+'</span><span class="pill b">'+esc(chTitle(c.ch))+'</span><button class="btn sm" data-act="endCards">그만하기</button></div>'+
 '<div class="bar" style="margin:8px 0"><i style="width:'+pct(CS.i/CS.q.length)+'%"></i></div>'+
 '<div class="card flash"><div>'+esc(front)+'</div>'+(CS.step==='grade'?'<div class="back">'+esc(back)+'</div>':'')+'</div>';
 if(CS.step==='pred'){
  h+='<p class="sub" style="text-align:center">답을 소리 내어 말하거나 머릿속으로 완성한 뒤, <b>얼마나 알 것 같은지</b> 고르세요.</p><div class="row" style="justify-content:center">'+
  '<button class="btn" data-act="pred" data-v="3" data-key="1">😀 알겠다 <span class="kbd">[1]</span></button>'+
  '<button class="btn" data-act="pred" data-v="2" data-key="2">🤔 애매하다 <span class="kbd">[2]</span></button>'+
  '<button class="btn" data-act="pred" data-v="1" data-key="3">😵 모르겠다 <span class="kbd">[3]</span></button></div>';
 }else{
  var pj=JOL[CS.pred].l;
  h+='<p class="sub" style="text-align:center">예측: <b>'+pj+'</b>. 실제로는 어땠나요? (정직하게!)</p><div class="row" style="justify-content:center">'+
  '<button class="btn ok" data-act="grade" data-v="right" data-key="1">✅ 맞았다 <span class="kbd">[1]</span></button>'+
  '<button class="btn" data-act="grade" data-v="hard" data-key="2">😐 겨우/부분 <span class="kbd">[2]</span></button>'+
  '<button class="btn bad" data-act="grade" data-v="wrong" data-key="3">❌ 틀렸다 <span class="kbd">[3]</span></button></div>';
 }
 app.innerHTML=h;
}
function cardsDone(){
 var r=CS.res,n=r.length,ok=r.filter(function(x){return x.g==='right'}).length;
 var over=r.filter(function(x){return x.pred===3&&x.g==='wrong'}).length;
 var under=r.filter(function(x){return x.pred===1&&x.g==='right'}).length;
 app.innerHTML='<h1>세션 완료 🎉</h1><div class="grid"><div class="card stat"><div class="big">'+n+'</div>본 카드</div><div class="card stat"><div class="big">'+(n?pct(ok/n):0)+'%</div>한 번에 맞춤</div><div class="card stat"><div class="big">'+over+'</div>착각(알겠다→틀림)</div><div class="card stat"><div class="big">'+under+'</div>겸손(모르겠다→맞음)</div></div>'+
 '<div class="callout '+(over>0?'warn':'ok')+'">'+(over>0?'<b>착각 '+over+'건:</b> “알겠다”고 느꼈지만 틀린 카드는 내일 다시 나옵니다. 익숙함(읽은 느낌)과 인출 능력은 다른 것입니다.':'<b>예측이 잘 맞았습니다.</b> 아는 것과 모르는 것을 구분하는 감각이 좋습니다.')+'</div>'+
 '<div class="row"><a class="btn pri" href="#/cards" data-act="again">다시 설정</a><a class="btn" href="#/stats">내 기록</a></div>';
 CS=null;
}

/* ---------- quiz ---------- */
function allQ(scope){
 var out=[];
 AP.chapters.forEach(function(c){
  if(scope!=='all'&&scope!=='weak'&&String(c.id)!==String(scope))return;
  c.quiz.forEach(function(q,i){out.push({id:c.id+':'+i,ch:c.id,q:q[0],o:q[1],a:q[2],w:q[3]})});
 });
 return out;
}
function quiz(arg){
 if(!QS){
  var opts='<option value="all">전체 섞어 풀기 (인터리빙)</option><option value="weak">약점 우선 (오답·착각 문항)</option>';
  AP.chapters.forEach(function(c){opts+='<option value="'+c.id+'">Ch.'+c.id+' '+esc(c.ko)+'</option>'});
  var wn=Object.keys(S.wrong).filter(function(k){return S.wrong[k]>0}).length;
  app.innerHTML='<h1>확신도 퀴즈</h1><p class="sub">답을 고른 뒤 <b>얼마나 확신하는지</b>를 함께 표시합니다. “확신했는데 틀림”이 가장 값진 학습 신호입니다.</p>'+
  '<div class="card"><div class="row"><label>범위 <select id="scope">'+opts+'</select></label>'+
  '<label>문항 수 <select id="cnt"><option>5</option><option selected>10</option><option>20</option></select></label></div>'+
  '<p class="small">착각 노트에 쌓인 문항: '+wn+'개</p><button class="btn pri" data-act="startQuiz">시작</button></div>';
  $('#scope').value=arg||'all';return;
 }
 if(QS.i>=QS.q.length)return quizDone();
 var q=QS.q[QS.i];
 var h='<div class="row"><span class="pill">'+(QS.i+1)+' / '+QS.q.length+'</span><span class="pill b">'+esc(chTitle(q.ch))+'</span></div><div class="bar" style="margin:8px 0"><i style="width:'+pct(QS.i/QS.q.length)+'%"></i></div>'+
 '<div class="card"><b>'+esc(q.q)+'</b><div class="opts">';
 q.opts.forEach(function(o,i){
  var cls='opt';
  if(QS.done){if(i===q.right)cls+=' right';else if(i===QS.sel)cls+=' wrong'}else if(i===QS.sel)cls+=' sel';
  h+='<button class="'+cls+'" data-act="pick" data-v="'+i+'"'+(QS.done?' disabled':'')+'>'+esc(o)+'</button>';
 });
 h+='</div>';
 if(!QS.done){
  h+='<p class="small">① 답을 고르고 ② 확신도를 눌러 제출</p><div class="row">'+
  [1,2,3].map(function(k){return '<button class="btn" data-act="conf" data-v="'+k+'" '+(QS.sel==null?'disabled':'')+'>'+['🎲','🤷','🎯'][k-1]+' '+CONF[k].l+'</button>'}).join('')+'</div>';
 }else{
  var ok=QS.sel===q.right,cf=QS.conf,msg;
  if(ok&&cf===3)msg=['ok','확신 + 정답. 잘 알고 있습니다. 이 문항은 간격을 늘려 다시 봅니다.'];
  else if(ok&&cf===1)msg=['warn','찍었는데 맞았습니다. 운일 수 있으니 해설을 읽고 근거를 확인하세요.'];
  else if(ok)msg=['ok','정답입니다. 확신이 조금 부족했으니 근거를 말로 설명해 보세요.'];
  else if(cf===3)msg=['bad','확신했는데 틀렸습니다 — 가장 위험한 “착각”입니다. 착각 노트에 저장했고 약점 퀴즈에 우선 출제됩니다.'];
  else if(cf===2)msg=['warn','반반이었는데 틀렸습니다. 해설을 읽고 헷갈린 지점을 짚어 보세요.'];
  else msg=['callout','모르는 부분을 정확히 알았습니다. 이것도 메타인지입니다.'];
  h+='<div class="callout '+(msg[0]==='callout'?'':msg[0])+'"><b>'+(ok?'정답':'오답')+'</b> · '+msg[1]+'</div><div class="callout"><b>해설</b> '+esc(q.w)+'</div><button class="btn pri" data-act="nextQ">'+(QS.i+1>=QS.q.length?'결과 보기':'다음')+'</button>';
 }
 h+='</div>';
 app.innerHTML=h;
}
function calibRows(log,levels){
 return [1,2,3].map(function(k){
  var xs=log.filter(function(e){return e.c===k});
  var ok=xs.filter(function(e){return e.ok}).length;
  return {label:levels[k].l,exp:levels[k].p,act:xs.length?ok/xs.length:null,n:xs.length};
 });
}
function calibHtml(rows){
 return '<div class="cal">'+rows.map(function(r){
  return '<div>'+esc(r.label)+'</div><div class="b2"><i style="width:'+pct(r.exp)+'%"></i><u style="width:'+(r.act==null?0:pct(r.act))+'%"></u></div><div class="small">'+(r.act==null?'—':pct(r.act)+'%')+' <span class="kbd">n='+r.n+'</span></div>';
 }).join('')+'</div><div class="small"><span class="key" style="background:var(--mute)"></span>내가 말한 확신 수준 &nbsp; <span class="key" style="background:var(--pri)"></span>실제 정답률 (아래 막대가 위 막대보다 짧으면 과신)</div>';
}
function quizDone(){
 var r=QS.res,n=r.length,ok=r.filter(function(x){return x.ok}).length;
 var bad=r.filter(function(x){return !x.ok&&x.c===3});
 var rows=calibRows(r.map(function(x){return {c:x.c,ok:x.ok}}),CONF);
 var avgc=r.reduce(function(s,x){return s+CONF[x.c].p},0)/n,gap=avgc-ok/n;
 var h='<h1>퀴즈 결과</h1><div class="grid"><div class="card stat"><div class="big">'+ok+' / '+n+'</div>정답</div><div class="card stat"><div class="big">'+(gap>0?'+':'')+pct(gap)+'%p</div>보정 오차<div class="small">+면 과신, −면 과소평가</div></div><div class="card stat"><div class="big">'+bad.length+'</div>확신 오답(착각)</div></div>'+
 '<h2>확신도별 실제 정답률</h2><div class="card">'+calibHtml(rows)+'</div>';
 if(bad.length)h+='<h2>착각 노트 (확신했는데 틀림)</h2>'+bad.map(function(x){var q=x.q;return '<div class="callout bad"><b>'+esc(q.q)+'</b><br>정답: '+esc(q.o[q.a])+'<br><span class="small">'+esc(q.w)+'</span></div>'}).join('');
 else h+='<div class="callout ok">확신 오답이 없습니다. 아는 것과 모르는 것을 잘 구분했습니다.</div>';
 h+='<div class="row" style="margin-top:12px"><a class="btn pri" href="#/quiz" data-act="again">다시</a><a class="btn" href="#/stats">내 기록</a></div>';
 app.innerHTML=h;QS=null;
}

/* ---------- recall ---------- */
function recall(arg){
 if(!RS){
  var opts='';AP.chapters.forEach(function(c){opts+='<option value="'+c.id+'">Ch.'+c.id+' '+esc(c.ko)+'</option>'});
  app.innerHTML='<h1>백지 복습 (Brain Dump)</h1><p class="sub">교재를 덮고, 섹션 제목만 보고 아는 것을 모두 써 봅니다. 그 후 핵심 포인트와 대조해 <b>예측 점수와 실제 점수의 차이</b>를 확인합니다.</p>'+
  '<div class="card"><label>챕터 <select id="rc">'+opts+'</select></label> <label>섹션 <select id="rs"></select></label><div style="margin-top:10px"><button class="btn pri" data-act="startRecall">시작</button></div></div>'+
  '<div class="callout">💡 <b>파인만 방식:</b> 전문용어를 줄이고 “중학생에게 설명하듯” 쓰면 이해의 빈틈이 바로 드러납니다.</div>';
  var fill=function(){var c=CH[+$('#rc').value];$('#rs').innerHTML=c.sections.map(function(s,i){return '<option value="'+i+'">'+esc(s.n+' '+s.ko)+'</option>'}).join('')};
  $('#rc').addEventListener('change',fill);$('#rc').value=arg||S.last||1;fill();return;
 }
 var c=CH[RS.ch],s=c.sections[RS.si];
 var h='<div class="row"><span class="pill">Ch.'+c.id+'</span><b>'+esc(s.n+' '+s.ko)+'</b> <span class="small">'+esc(s.en)+'</span></div>';
 if(RS.step===1){
  h+='<div class="card"><h3>① 예측: 이 섹션을 얼마나 설명할 수 있을까요?</h3><input type="range" id="pr" min="0" max="100" step="5" value="50"><div class="row"><b id="prv">50%</b><span class="small">핵심 포인트 중 몇 %를 쓸 수 있을지 예상</span></div><button class="btn pri" data-act="rc2" style="margin-top:8px">예측 확정, 쓰기 시작</button></div>';
 }else if(RS.step===2){
  h+='<div class="card"><h3>② 백지에 쓰기</h3><p class="small">책을 보지 말고 기억나는 것을 모두 적으세요. 구조·순서·원인-결과까지 써 보면 좋습니다. (예측 '+RS.pred+'%)</p><textarea id="ta" placeholder="여기에 씁니다. 저장되지 않고 이 화면에서만 사용됩니다."></textarea><button class="btn pri" data-act="rc3" style="margin-top:8px">다 썼다 → 정답과 대조</button></div>';
 }else{
  h+='<div class="card"><h3>③ 대조: 내가 쓴 것에 포함된 항목을 체크하세요</h3>'+(s.an?'<div class="callout"><b>비유</b> '+esc(s.an)+'</div>':'')+
  s.pts.map(function(p,i){return '<label class="cb"><input type="checkbox" class="ck"><span>'+esc(p)+'</span></label>'}).join('')+
  '<button class="btn pri" data-act="rc4" style="margin-top:8px">채점</button></div>';
 }
 app.innerHTML=h;
 if(RS.step===1){$('#pr').addEventListener('input',function(){$('#prv').textContent=this.value+'%'})}
}

/* ---------- mnemonics ---------- */
function mnem(){
 var h='<h1>암기법 모음</h1><p class="sub">이 앱의 암기법은 크게 세 갈래입니다: <b>① 기억술(두문자·이야기)</b> <b>② 의학용어 어근</b> <b>③ 인출 연습(카드·백지)</b>.</p>'+
 '<div class="callout ok"><b>의학용어 어근 ('+AP.roots.length+'개)</b> — 용어를 통째로 외우지 말고 조각(접두사·어근·접미사)으로 쪼개면 모르는 단어도 추측할 수 있습니다. <button class="btn sm pri" data-act="goCards" data-v="0">어근 카드 학습</button></div>'+
 '<div class="card"><table><tr><th>어근</th><th>뜻 / 예</th></tr>'+AP.roots.map(function(r){return '<tr><td><b>'+esc(r[0])+'</b></td><td>'+esc(r[1])+'</td></tr>'}).join('')+'</table></div>'+
 '<h2>챕터별 기억술</h2>';
 AP.chapters.forEach(function(c){c.mnem.forEach(function(m){h+='<div class="callout"><span class="pill">Ch.'+c.id+'</span> <b>'+esc(m[0])+'</b><br>'+esc(m[1])+'</div>'})});
 h+='<h2>직접 만드는 기억술 4단계</h2><div class="card"><ol><li><b>뼈대</b>: 외울 목록이 몇 개인지 먼저 센다 (예: 뇌신경 12쌍).</li><li><b>변환</b>: 첫 글자 → 문장/이름/노래로 바꾼다 (두문자).</li><li><b>장면</b>: 몸의 위치와 연결한다 (위→아래 순서, 해당 부위 상상).</li><li><b>인출</b>: 다음 날 백지에 써 본다. 틀린 부분만 장면을 수정한다.</li></ol></div>';
 app.innerHTML=h;
}

/* ---------- stats ---------- */
function stats(){
 var jolLog=S.jol.map(function(e){return {c:e.p,ok:e.ok>=1}});
 var qLog=S.qlog.map(function(e){return {c:e.c,ok:e.ok}});
 var h='<h1>내 기록</h1><p class="sub">모든 기록은 이 브라우저(localStorage)에만 저장됩니다. 기기를 바꿀 땐 아래에서 내보내기/가져오기를 하세요.</p>';
 h+='<h2>🧭 카드 예측 보정 (JOL)</h2><div class="card">'+(jolLog.length?calibHtml(calibRows(jolLog,JOL)):'<span class="small">카드를 학습하면 표시됩니다.</span>')+'</div>';
 h+='<h2>🧭 퀴즈 확신도 보정</h2><div class="card">'+(qLog.length?calibHtml(calibRows(qLog,CONF)):'<span class="small">퀴즈를 풀면 표시됩니다.</span>')+'</div>';
 if(S.recall.length){
  var last=S.recall.slice(-10),gap=last.reduce(function(s,e){return s+(e.pred-e.score)},0)/last.length;
  h+='<h2>🧭 백지 복습: 예측 vs 실제</h2><div class="card">최근 '+last.length+'회 평균 예측-실제 차이 <b>'+(gap>0?'+':'')+Math.round(gap)+'%p</b> '+(gap>10?'(과신 경향)':gap<-10?'(과소평가 경향)':'(비교적 정확)')+'<table style="margin-top:8px"><tr><th>섹션</th><th>예측</th><th>실제</th></tr>'+last.slice().reverse().map(function(e){return '<tr><td>'+esc(e.sec)+'</td><td>'+e.pred+'%</td><td>'+e.score+'%</td></tr>'}).join('')+'</table></div>';
 }
 h+='<h2>챕터별 현황</h2><div class="card"><table><tr><th>챕터</th><th>카드 숙달</th><th>퀴즈 정답률</th><th>착각</th></tr>';
 AP.chapters.forEach(function(c){
  var qs=S.qlog.filter(function(e){return e.ch===c.id}),ok=qs.filter(function(e){return e.ok}).length;
  var bad=qs.filter(function(e){return !e.ok&&e.c===3}).length;
  h+='<tr><td><a href="#/learn/'+c.id+'">Ch.'+c.id+' '+esc(c.ko)+'</a></td><td>'+pct(chMastery(c.id))+'%</td><td>'+(qs.length?pct(ok/qs.length)+'% ('+qs.length+')':'—')+'</td><td>'+(bad?'<span class="pill r">'+bad+'</span>':'')+'</td></tr>';
 });
 h+='</table></div>';
 var wk=Object.keys(S.wrong).filter(function(k){return S.wrong[k]>0});
 h+='<h2>착각 노트 (오답 누적 문항)</h2>';
 if(!wk.length)h+='<div class="card small">아직 없습니다.</div>';
 else{var qm={};allQ('all').forEach(function(q){qm[q.id]=q});
  wk.slice(0,30).forEach(function(k){var q=qm[k];if(!q)return;h+='<div class="callout bad"><span class="pill">Ch.'+q.ch+'</span> <b>'+esc(q.q)+'</b><br>정답: '+esc(q.o[q.a])+'<br><span class="small">'+esc(q.w)+'</span></div>'});}
 h+='<h2>데이터</h2><div class="row"><button class="btn" data-act="export">내보내기(JSON)</button><label class="btn">가져오기<input type="file" id="imp" accept="application/json" hidden></label><button class="btn bad" data-act="reset">모두 초기화</button></div>';
 app.innerHTML=h;
 $('#imp').addEventListener('change',function(e){var f=e.target.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var o=JSON.parse(r.result);if(!o||typeof o!=='object'||!o.cards)throw 0;S=Object.assign(def(),o);save();alert('가져왔습니다.');stats()}catch(x){alert('올바른 기록 파일이 아닙니다.')}};r.readAsText(f)});
}

/* ---------- actions ---------- */
var A={
 goCards:function(t){CS=null;S._scope=t.dataset.v;go('#/cards/'+t.dataset.v)},
 goQuiz:function(t){QS=null;go('#/quiz/'+t.dataset.v)},
 goRecall:function(t){RS=null;go('#/recall/'+t.dataset.v)},
 markRead:function(t){var id=t.dataset.v;if(S.read[id])delete S.read[id];else S.read[id]=1;touch();chapter(+id)},
 again:function(){CS=null;QS=null;RS=null},
 startCards:function(){
  var scope=$('#scope').value,cram=$('#cram').checked;S._scope=scope;S.dir=$('#dir').value;
  var pool=deckCards(scope==='due'?'all':scope);
  var due=pool.filter(isDue).sort(function(a,b){return S.cards[a.id].due-S.cards[b.id].due});
  var nw=pool.filter(isNew).slice(0,10);
  var q=scope==='due'?due.slice(0,30):due.concat(nw).slice(0,30);
  if(cram){var rest=pool.filter(function(c){return !isDue(c)&&!isNew(c)});q=shuffle(q.concat(shuffle(rest).slice(0,Math.max(0,20-q.length))))}
  if(!q.length){alert('지금 학습할 카드가 없습니다. “벼락치기”를 켜거나 다른 덱을 고르세요.');return}
  CS={q:q,i:0,step:'pred',pred:0,res:[],re:{}};save();cards();
 },
 endCards:function(){CS.i=CS.q.length;cards()},
 pred:function(t){CS.pred=+t.dataset.v;CS.step='grade';cards()},
 grade:function(t){
  var g=t.dataset.v,c=CS.q[CS.i],s=S.cards[c.id]||{box:0,due:0,n:0,lapses:0};
  s.n++;
  if(g==='right'){s.box=Math.min(5,s.box+1);s.due=dueTs(INTERVALS[s.box]||1)}
  else if(g==='hard'){s.box=Math.max(1,s.box);s.due=dueTs(1)}
  else{s.box=0;s.lapses++;s.due=dueTs(0);if(!CS.re[c.id]){CS.re[c.id]=1;CS.q.push(c)}}
  S.cards[c.id]=s;
  S.jol.push({p:CS.pred,ok:g==='right'?1:g==='hard'?.5:0,t:Date.now()});if(S.jol.length>2000)S.jol.shift();
  CS.res.push({pred:CS.pred,g:g});CS.i++;CS.step='pred';touch();cards();
 },
 startQuiz:function(){
  var scope=$('#scope').value,cnt=+$('#cnt').value,pool=allQ(scope==='weak'?'all':scope);
  if(scope==='weak'){
   var seen={};S.qlog.forEach(function(e){seen[e.id]=1});
   var wk=pool.filter(function(q){return S.wrong[q.id]>0}),un=pool.filter(function(q){return !seen[q.id]&&!(S.wrong[q.id]>0)}),rest=pool.filter(function(q){return seen[q.id]&&!(S.wrong[q.id]>0)});
   pool=shuffle(wk).concat(shuffle(un)).concat(shuffle(rest));
  }else pool=shuffle(pool);
  pool=pool.slice(0,cnt).map(function(q){var idx=shuffle(q.o.map(function(_,i){return i}));return {id:q.id,ch:q.ch,q:q.q,o:q.o,a:q.a,w:q.w,opts:idx.map(function(i){return q.o[i]}),right:idx.indexOf(q.a)}});
  QS={q:pool,i:0,sel:null,done:false,conf:0,res:[]};quiz();
 },
 pick:function(t){if(QS.done)return;QS.sel=+t.dataset.v;quiz()},
 conf:function(t){
  var q=QS.q[QS.i],ok=QS.sel===q.right,c=+t.dataset.v;QS.conf=c;QS.done=true;
  QS.res.push({ok:ok,c:c,q:{q:q.q,o:q.o,a:q.a,w:q.w}});
  S.qlog.push({id:q.id,ch:q.ch,ok:ok,c:c,t:Date.now()});if(S.qlog.length>3000)S.qlog.shift();
  if(!ok)S.wrong[q.id]=(S.wrong[q.id]||0)+(c===3?2:1);
  else if(S.wrong[q.id]&&c>=2)S.wrong[q.id]=Math.max(0,S.wrong[q.id]-1);
  touch();quiz();
 },
 nextQ:function(){QS.i++;QS.sel=null;QS.done=false;QS.conf=0;quiz()},
 startRecall:function(){RS={ch:+$('#rc').value,si:+$('#rs').value,step:1};recall()},
 rc2:function(){RS.pred=+$('#pr').value;RS.step=2;recall()},
 rc3:function(){RS.step=3;recall()},
 rc4:function(){
  var cks=document.querySelectorAll('.ck'),n=cks.length,k=0;cks.forEach(function(c){if(c.checked)k++});
  var score=Math.round(k/n*100),c=CH[RS.ch],s=c.sections[RS.si],gap=RS.pred-score;
  S.recall.push({sec:s.n+' '+s.ko,pred:RS.pred,score:score,t:Date.now()});touch();
  var miss=[];cks.forEach(function(c,i){if(!c.checked)miss.push(s.pts[i])});
  app.innerHTML='<h1>결과</h1><div class="grid"><div class="card stat"><div class="big">'+RS.pred+'%</div>예측</div><div class="card stat"><div class="big">'+score+'%</div>실제</div><div class="card stat"><div class="big">'+(gap>0?'+':'')+gap+'%p</div>차이</div></div>'+
  '<div class="callout '+(gap>15?'warn':'ok')+'">'+(gap>15?'<b>과신:</b> 읽으면 익숙해서 “안다”고 느끼지만, 꺼내 쓰는 능력은 그보다 낮았습니다. 내일 이 섹션만 다시 백지 복습을 해 보세요.':gap<-15?'<b>과소평가:</b> 생각보다 많이 알고 있습니다. 자신감을 가져도 됩니다.':'<b>예측이 정확합니다.</b> 메타인지가 잘 작동하고 있습니다.')+'</div>'+
  (miss.length?'<h2>빠뜨린 것 (내일 다시)</h2><ul class="pts">'+miss.map(function(m){return '<li>'+esc(m)+'</li>'}).join('')+'</ul>':'<div class="callout ok">모두 떠올렸습니다!</div>')+
  '<div class="row"><a class="btn pri" href="#/recall" data-act="again">다른 섹션</a><a class="btn" href="#/learn/'+RS.ch+'">챕터로</a></div>';
  RS=null;
 },
 export:function(){var b=new Blob([JSON.stringify(S)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='ap-study-'+dayStr()+'.json';a.click()},
 reset:function(){if(confirm('모든 학습 기록을 삭제할까요? 되돌릴 수 없습니다.')){S=def();save();stats()}}
};
document.addEventListener('click',function(e){
 var t=e.target.closest('[data-act]');if(!t||t.disabled)return;
 var f=A[t.dataset.act];if(f){f(t,e)}
});
document.addEventListener('keydown',function(e){
 if(!CS||/INPUT|TEXTAREA|SELECT/.test((e.target.tagName||'')))return;
 var b=document.querySelector('[data-key="'+e.key+'"]');if(b)b.click();
});
route();
})();
