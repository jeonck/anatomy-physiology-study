(function(){
'use strict';
var UNITS={
 1:['유닛 1','신체의 조직 수준','Unit 1','Levels of Organization'],
 2:['유닛 2','지지와 운동','Unit 2','Support and Movement'],
 3:['유닛 3','조절·통합·제어','Unit 3','Regulation, Integration, and Control'],
 4:['유닛 4','체액과 수송','Unit 4','Fluids and Transport'],
 5:['유닛 5','에너지·유지·환경과의 교환','Unit 5','Energy, Maintenance, and Environmental Exchange'],
 6:['유닛 6','인간 발생과 생명의 연속성','Unit 6','Human Development and the Continuity of Life']
};
var INTERVALS=[0,1,3,7,14,30];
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
function def(){return {cards:{},qlog:[],jol:[],recall:[],read:{},days:[],wrong:{},dir:'t2d',last:null,lang:'ko'}}
function load(){try{var o=JSON.parse(localStorage.getItem(KEY)||'{}');var d=def();for(var k in d){if(o[k]!==undefined)d[k]=o[k]}return d}catch(e){return def()}}
var S=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

/* ---------- i18n ---------- */
function isEn(){return S.lang==='en'}
function T(ko,en){return isEn()?en:ko}
function conf(){return {1:{l:T('찍었다','Guessing'),p:.33},2:{l:T('반반','Unsure'),p:.66},3:{l:T('확신','Sure'),p:.95}}}
function jolL(){return {1:{l:T('모르겠다','No idea'),p:.2},2:{l:T('애매하다','Not sure'),p:.55},3:{l:T('알겠다','I know it'),p:.9}}}
function uLabel(u){return isEn()?UNITS[u][2]:UNITS[u][0]}
function uName(u){return isEn()?UNITS[u][3]:UNITS[u][1]}
function cTitle(c){return isEn()?c.en:c.ko}
function cOther(c){return isEn()?c.ko:c.en}
function enD(id){return (AP.en&&AP.en[id])||null}
function hookOf(c){var e=enD(c.id);return isEn()&&e?e.hook:c.hook}
function secsOf(c){
 var e=enD(c.id);
 return c.sections.map(function(s,i){
  var x=isEn()&&e&&e.sec[i]?e.sec[i]:s;
  return {n:s.n,title:isEn()?s.en:s.ko,sub:isEn()?s.ko:s.en,an:x.an,pts:x.pts};
 });
}
function termsOf(c){var e=enD(c.id);return isEn()&&e&&e.terms.length===c.terms.length?e.terms:c.terms}
function mnemOf(c){var e=enD(c.id);return isEn()&&e&&e.mnem?e.mnem:c.mnem}
function rootsOf(){return isEn()&&AP.rootsEn&&AP.rootsEn.length===AP.roots.length?AP.rootsEn:AP.roots}
function getQ(ch,qi){
 var c=CH[ch],k=c.quiz[qi],e=enD(ch);
 if(isEn()&&e&&e.quiz[qi])return {q:e.quiz[qi][0],o:e.quiz[qi][1],a:k[2],w:e.quiz[qi][2]};
 return {q:k[0],o:k[1],a:k[2],w:k[3]};
}
function cardText(c){return c.ch===0?rootsOf()[c.i]:termsOf(CH[c.ch])[c.i]}
function chTitle(id){return id===0?T('의학용어 어근','Medical word roots'):('Ch.'+id+' '+cTitle(CH[id]))}

function dayStr(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function touch(){var t=dayStr();if(S.days.indexOf(t)<0)S.days.push(t);save()}
function streak(){var n=0,d=new Date();if(S.days.indexOf(dayStr(d))<0)d.setDate(d.getDate()-1);while(S.days.indexOf(dayStr(d))>=0){n++;d.setDate(d.getDate()-1)}return n}
function dueTs(days){var d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+days);return d.getTime()}

/* ---------- cards ---------- */
var _cards=null;
function allCards(){
 if(_cards)return _cards;_cards=[];
 AP.chapters.forEach(function(c){c.terms.forEach(function(t,i){_cards.push({id:c.id+':'+i,ch:c.id,i:i})})});
 AP.roots.forEach(function(r,i){_cards.push({id:'0:'+i,ch:0,i:i})});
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

/* ---------- chrome (nav, footer, title) ---------- */
function applyChrome(){
 var nav={home:['홈','Home'],learn:['교재','Textbook'],cards:['카드','Cards'],quiz:['퀴즈','Quiz'],recall:['백지복습','Recall'],mnem:['암기법','Mnemonics'],stats:['내 기록','My stats']};
 document.querySelectorAll('#nav a').forEach(function(a){var n=nav[a.dataset.p];if(n)a.textContent=T(n[0],n[1])});
 document.documentElement.lang=isEn()?'en':'ko';
 document.title=T('해부생리학 메타인지 스터디 · OpenStax A&P 2e','A&P Metacognition Study · OpenStax A&P 2e');
 var lb=$('#lang');lb.textContent=isEn()?'한국어':'EN';lb.title=isEn()?'한국어로 보기':'Switch to English';
 $('#foot').innerHTML=isEn()
  ?'<p>This app follows the structure of <a href="'+BASE+'1-introduction" target="_blank" rel="noopener">OpenStax <em>Anatomy and Physiology 2e</em></a> (J. Gordon Betts et al., CC BY-NC-SA 4.0). It is a noncommercial study adaptation (summaries and study aids, with Korean and English versions) released under the same CC BY-NC-SA 4.0 license. It is not an official OpenStax product and is not endorsed by OpenStax. Content is a study aid; check the original textbook for exact definitions.</p>'
  :'<p>본 앱은 <a href="'+BASE+'1-introduction" target="_blank" rel="noopener">OpenStax <em>Anatomy and Physiology 2e</em></a>(J. Gordon Betts 외, CC BY-NC-SA 4.0)의 구조를 따라 한국어·영어로 요약·재구성한 비상업적 학습용 파생물이며, 동일 라이선스(CC BY-NC-SA 4.0)로 공개됩니다. OpenStax의 공식 제품이 아니며 보증을 받지 않았습니다. 내용은 학습 보조용이므로 정확한 정의는 원문 교재로 확인하세요.</p>';
}

/* ---------- router ---------- */
var CS=null,QS=null,RS=null;
function route(){
 var p=(location.hash||'#/home').split('/');var page=p[1]||'home',arg=p[2];
 applyChrome();
 document.querySelectorAll('#nav a').forEach(function(a){a.classList.toggle('on',a.dataset.p===page)});
 var f={home:home,learn:learn,cards:cards,quiz:quiz,recall:recall,mnem:mnem,stats:stats}[page]||home;
 f(arg);
}
window.addEventListener('hashchange',function(){CS=null;QS=null;RS=null;route();window.scrollTo(0,0)});
function go(h){if(location.hash===h)route();else location.hash=h}

/* ---------- home ---------- */
function home(){
 var cs=allCards(),due=cs.filter(isDue).length,nw=cs.filter(isNew).length;
 var read=Object.keys(S.read).length,qn=S.qlog.length;
 var last=S.last&&CH[S.last]?'<a class="btn" href="#/learn/'+S.last+'">'+T('이어서: ','Continue: ')+'Ch.'+S.last+' '+esc(cTitle(CH[S.last]))+'</a>':'';
 app.innerHTML='<h1>'+T('읽고 끝내지 말고, 꺼내 보며 공부하기','Don\'t just read it. Pull it out of your head.')+'</h1>'+
 '<p class="sub">'+T('OpenStax <em>Anatomy and Physiology 2e</em>의 28개 챕터를 직관 → 인출 → 점검 순서로 공부합니다. 핵심은 “내가 안다고 느끼는 것”과 “실제로 아는 것”의 차이를 줄이는 것입니다.','Study the 28 chapters of OpenStax <em>Anatomy and Physiology 2e</em> in the order intuition, retrieval, check. The goal is to shrink the gap between what you feel you know and what you actually know.')+'</p>'+
 '<div class="grid">'+
 '<div class="card stat"><div class="big">'+due+'</div>'+T('오늘 복습할 카드','Cards due today')+'</div>'+
 '<div class="card stat"><div class="big">'+streak()+T('일',' d')+'</div>'+T('연속 학습','Day streak')+'</div>'+
 '<div class="card stat"><div class="big">'+read+'/'+AP.chapters.length+'</div>'+T('읽은 챕터','Chapters read')+'</div>'+
 '<div class="card stat"><div class="big">'+qn+'</div>'+T('푼 퀴즈 문항','Quiz items answered')+'</div></div>'+
 '<h2>'+T('오늘의 추천 루틴 (약 30분)','Suggested routine today (about 30 min)')+'</h2><div class="card"><ol style="margin:0;padding-left:20px">'+
 '<li>'+T('<b>복습 카드 먼저</b> — 어제까지 배운 것부터 꺼내 봅니다. ','<b>Review cards first</b>: pull out what you learned earlier. ')+'<a href="#/cards">'+T('카드 시작 ('+due+'장 대기, 새 카드 '+nw+'장)','Start cards ('+due+' due, '+nw+' new)')+'</a></li>'+
 '<li>'+T('<b>새 챕터 읽기</b> — 직관 비유 → 핵심 포인트 순서로 10분. ','<b>Read a new chapter</b>: analogy first, then key points, 10 min. ')+'<a href="#/learn">'+T('교재 보기','Open textbook')+'</a></li>'+
 '<li>'+T('<b>백지 복습</b> — 책 덮고 아는 것을 써 봅니다. ','<b>Blank-page recall</b>: close the book and write what you know. ')+'<a href="#/recall">'+T('백지복습','Recall')+'</a></li>'+
 '<li>'+T('<b>확신도 퀴즈</b> — 답과 함께 “얼마나 확신하는지” 표시. ','<b>Confidence quiz</b>: answer and rate how sure you are. ')+'<a href="#/quiz">'+T('퀴즈','Quiz')+'</a></li>'+
 '<li>'+T('<b>내 기록 확인</b> — 착각한 곳(확신했는데 틀림)만 골라 내일 다시. ','<b>Check your stats</b>: revisit tomorrow only the items you were sure about but got wrong. ')+'<a href="#/stats">'+T('내 기록','My stats')+'</a></li></ol>'+
 '<div class="row" style="margin-top:10px">'+last+'</div></div>'+
 '<h2>'+T('이 앱이 쓰는 학습 원리','Learning principles used here')+'</h2><div class="grid">'+
 principle(T('🎯 인출 연습','🎯 Retrieval practice'),T('읽기보다 “떠올리기”가 오래 남습니다. 카드는 답을 보기 전에 먼저 떠올리게 합니다.','Recalling beats rereading. Cards make you retrieve before you see the answer.'))+
 principle(T('📆 간격 반복','📆 Spaced repetition'),T('1·3·7·14·30일 간격으로 카드가 다시 나타납니다. 틀리면 처음부터.','Cards return after 1, 3, 7, 14, and 30 days. A miss resets the card.'))+
 principle(T('🧭 확신도 보정','🧭 Confidence calibration'),T('정답과 함께 확신도를 기록해 과신(확신했는데 오답)을 찾아냅니다.','Rate confidence with each answer to catch overconfidence (sure but wrong).'))+
 principle(T('📝 백지 복습','📝 Blank-page recall'),T('예측 점수 → 직접 쓰기 → 채점. 예측과 실제의 차이가 메타인지입니다.','Predict a score, write, then grade. The gap between prediction and result is metacognition.'))+
 principle(T('🧩 직관·기억술','🧩 Intuition and mnemonics'),T('먼저 비유로 큰 그림, 이후 연상·두문자·어근으로 세부를 붙입니다.','Get the big picture with analogies, then attach details with mnemonics and word roots.'))+
 principle(T('🔀 섞어 풀기','🔀 Interleaving'),T('전체 퀴즈는 챕터를 섞어서 출제해 “어느 단원인지” 힌트 없이 구별하게 합니다.','The all-chapters quiz mixes topics so you can\'t rely on knowing the chapter.'))+
 '</div>';
}
function principle(t,d){return '<div class="card"><b>'+t+'</b><div class="small">'+d+'</div></div>'}

/* ---------- learn ---------- */
function learn(arg){
 if(arg&&CH[arg])return chapter(+arg);
 var q=(S._q||'');
 app.innerHTML='<h1>'+T('교재 — 챕터별 학습','Textbook: chapter by chapter')+'</h1><p class="sub">'+T('각 챕터는 <b>직관 한 줄 → 섹션별 핵심 → 용어 → 기억술</b> 순서입니다. 자세한 원문과 그림은 OpenStax에서 확인하세요.','Each chapter goes <b>one-line intuition, section highlights, terms, mnemonics</b>. See OpenStax for the full text and figures.')+'</p>'+
 '<input type="search" id="q" placeholder="'+T('용어 검색 (예: 항상성, 시냅스, nephron)','Search terms (e.g. homeostasis, synapse, nephron)')+'" value="'+esc(q)+'">'+
 '<div id="res"></div><div id="list"></div>';
 var render=function(){
  var v=$('#q').value.trim().toLowerCase();S._q=v;var out='';
  if(v){
   var hits=[];AP.chapters.forEach(function(c){termsOf(c).forEach(function(t,i){var k=c.terms[i];if((t[0]+' '+t[1]+' '+k[0]+' '+k[1]).toLowerCase().indexOf(v)>=0)hits.push([c,t])})});
   var rs=rootsOf();AP.roots.forEach(function(k,i){var t=rs[i];if((t[0]+' '+t[1]+' '+k[0]+' '+k[1]).toLowerCase().indexOf(v)>=0)hits.push([null,t])});
   out='<div class="card"><b>'+T('검색 결과 '+hits.length+'건',hits.length+' results')+'</b>'+hits.slice(0,40).map(function(x){return '<div style="margin-top:8px"><b>'+esc(x[1][0])+'</b> <span class="pill b">'+(x[0]?'Ch.'+x[0].id:T('어근','Root'))+'</span><div class="small">'+esc(x[1][1])+'</div></div>'}).join('')+'</div>';
  }
  $('#res').innerHTML=out;
  var l='';
  for(var u=1;u<=6;u++){
   l+='<h2>'+uLabel(u)+' · '+uName(u)+'</h2><div class="grid">';
   AP.chapters.filter(function(c){return c.unit===u}).forEach(function(c){
    var m=chMastery(c.id);
    l+='<a class="card" style="text-decoration:none;color:inherit" href="#/learn/'+c.id+'"><div class="row"><span class="pill">Ch.'+c.id+'</span>'+(S.read[c.id]?'<span class="pill g">'+T('읽음','Read')+'</span>':'')+'</div><div style="font-weight:700;margin:6px 0 2px">'+esc(cTitle(c))+'</div><div class="small">'+esc(cOther(c))+'</div><div class="bar g" style="margin-top:8px"><i style="width:'+pct(m)+'%"></i></div><div class="small">'+T('카드 숙달 ','Card mastery ')+pct(m)+'%</div></a>';
   });
   l+='</div>';
  }
  $('#list').innerHTML=l;
 };
 $('#q').addEventListener('input',render);render();
}
function chapter(id){
 var c=CH[id];S.last=id;save();
 var prev=CH[id-1],next=CH[id+1],terms=termsOf(c);
 var h='<div class="row"><a class="btn sm" href="#/learn">'+T('← 목차','← Contents')+'</a>'+(prev?'<a class="btn sm" href="#/learn/'+(id-1)+'">'+T('이전','Prev')+'</a>':'')+(next?'<a class="btn sm" href="#/learn/'+(id+1)+'">'+T('다음','Next')+'</a>':'')+'</div>'+
 '<h1>Ch.'+c.id+' '+esc(cTitle(c))+'</h1><p class="sub">'+esc(cOther(c))+' · '+uLabel(c.unit)+' '+uName(c.unit)+'</p>'+
 '<div class="callout pri"><b>'+T('먼저 직관 한 줄','Intuition first')+'</b><br>'+esc(hookOf(c))+'</div>'+
 '<div class="callout warn"><b>'+T('읽기 전에 30초:','30 seconds before reading:')+'</b> '+T('이 챕터 제목만 보고 “이미 아는 것”을 머릿속으로 3가지 떠올려 보세요. 틀려도 괜찮습니다. 그 시도가 이후 기억을 강화합니다.','From the title alone, recall 3 things you already know. Being wrong is fine; the attempt strengthens later memory.')+'</div>';
 secsOf(c).forEach(function(s,i){
  h+='<details class="sec" '+(i<2?'open':'')+'><summary>'+esc(s.n+' '+s.title)+' <span class="small">'+esc(s.sub)+'</span></summary>'+
  (s.an?'<div class="callout"><b>'+T('비유','Analogy')+'</b> '+esc(s.an)+'</div>':'')+
  '<ul class="pts">'+s.pts.map(function(p){return '<li>'+esc(p)+'</li>'}).join('')+'</ul></details>';
 });
 h+='<h2>'+T('핵심 용어','Key terms')+' ('+terms.length+')</h2><div class="card"><table><tr><th style="width:34%">'+T('용어','Term')+'</th><th>'+T('뜻','Meaning')+'</th></tr>'+terms.map(function(t){return '<tr><td><b>'+esc(t[0])+'</b></td><td>'+esc(t[1])+'</td></tr>'}).join('')+'</table></div>';
 h+='<h2>'+T('기억술','Mnemonics')+'</h2>'+mnemOf(c).map(function(m){return '<div class="callout ok"><b>'+esc(m[0])+'</b><br>'+esc(m[1])+'</div>'}).join('');
 h+='<h2>'+T('이제 꺼내 보기','Now retrieve it')+'</h2><div class="row">'+
 '<button class="btn pri" data-act="goCards" data-v="'+id+'">'+T('이 챕터 카드 학습','Study this chapter\'s cards')+'</button>'+
 '<button class="btn pri" data-act="goQuiz" data-v="'+id+'">'+T('이 챕터 퀴즈','Quiz this chapter')+'</button>'+
 '<button class="btn" data-act="goRecall" data-v="'+id+'">'+T('백지 복습','Blank-page recall')+'</button>'+
 '<button class="btn ok" data-act="markRead" data-v="'+id+'">'+(S.read[id]?T('읽음 표시 해제','Unmark as read'):T('읽음 표시','Mark as read'))+'</button>'+
 '<a class="btn" target="_blank" rel="noopener" href="'+BASE+id+'-introduction">'+T('OpenStax 원문 ↗','OpenStax original ↗')+'</a></div>';
 app.innerHTML=h;
}

/* ---------- cards ---------- */
function cards(arg){
 if(!CS){
  var scope=arg||S._scope||'due';
  var a=allCards(),due=a.filter(isDue).length,nw=a.filter(isNew).length;
  var opts='<option value="due">'+T('오늘 복습할 카드 (전체)','Cards due today (all)')+'</option><option value="all">'+T('전체 덱','Whole deck')+'</option><option value="0">'+T('의학용어 어근','Medical word roots')+'</option>';
  AP.chapters.forEach(function(c){opts+='<option value="'+c.id+'">Ch.'+c.id+' '+esc(cTitle(c))+'</option>'});
  app.innerHTML='<h1>'+T('플래시카드 — 간격 반복 + 예측','Flashcards: spaced repetition + prediction')+'</h1>'+
  '<p class="sub">'+T('카드를 보고 <b>먼저 떠올린 뒤</b> “알겠다/애매/모르겠다”를 예측하세요. 답을 확인한 다음 실제 결과를 고르면, 예측과 실제의 차이가 기록됩니다.','Look at a card, <b>try to recall first</b>, then predict "know it / not sure / no idea". After seeing the answer, pick the real result; the gap is recorded.')+'</p>'+
  '<div class="card"><div class="row"><label>'+T('덱','Deck')+' <select id="scope">'+opts+'</select></label>'+
  '<label>'+T('방향','Direction')+' <select id="dir"><option value="t2d">'+T('용어 → 뜻','Term → meaning')+'</option><option value="d2t">'+T('뜻 → 용어','Meaning → term')+'</option></select></label>'+
  '<label class="row"><input type="checkbox" id="cram"> '+T('예정 아닌 카드도 포함(벼락치기)','Include cards not due (cramming)')+'</label></div>'+
  '<p class="small">'+T('전체 대기 '+due+'장 · 아직 안 본 카드 '+nw+'장 (한 세션에 새 카드 최대 10장)',due+' due · '+nw+' not yet seen (max 10 new cards per session)')+'</p>'+
  '<button class="btn pri" data-act="startCards">'+T('시작','Start')+'</button></div>';
  $('#scope').value=scope;$('#dir').value=S.dir||'t2d';
  return;
 }
 if(CS.i>=CS.q.length)return cardsDone();
 var c=CS.q[CS.i],tx=cardText(c),t2d=(S.dir||'t2d')==='t2d',front=t2d?tx[0]:tx[1],back=t2d?tx[1]:tx[0];
 var h='<div class="row"><span class="pill">'+(CS.i+1)+' / '+CS.q.length+'</span><span class="pill b">'+esc(chTitle(c.ch))+'</span><button class="btn sm" data-act="endCards">'+T('그만하기','Stop')+'</button></div>'+
 '<div class="bar" style="margin:8px 0"><i style="width:'+pct(CS.i/CS.q.length)+'%"></i></div>'+
 '<div class="card flash"><div>'+esc(front)+'</div>'+(CS.step==='grade'?'<div class="back">'+esc(back)+'</div>':'')+'</div>';
 if(CS.step==='pred'){
  h+='<p class="sub" style="text-align:center">'+T('답을 소리 내어 말하거나 머릿속으로 완성한 뒤, <b>얼마나 알 것 같은지</b> 고르세요.','Say or form the answer in your head, then pick <b>how well you think you know it</b>.')+'</p><div class="row" style="justify-content:center">'+
  '<button class="btn" data-act="pred" data-v="3" data-key="1">😀 '+jolL()[3].l+' <span class="kbd">[1]</span></button>'+
  '<button class="btn" data-act="pred" data-v="2" data-key="2">🤔 '+jolL()[2].l+' <span class="kbd">[2]</span></button>'+
  '<button class="btn" data-act="pred" data-v="1" data-key="3">😵 '+jolL()[1].l+' <span class="kbd">[3]</span></button></div>';
 }else{
  h+='<p class="sub" style="text-align:center">'+T('예측: ','Prediction: ')+'<b>'+jolL()[CS.pred].l+'</b>. '+T('실제로는 어땠나요? (정직하게!)','How did it really go? (Be honest!)')+'</p><div class="row" style="justify-content:center">'+
  '<button class="btn ok" data-act="grade" data-v="right" data-key="1">✅ '+T('맞았다','Got it')+' <span class="kbd">[1]</span></button>'+
  '<button class="btn" data-act="grade" data-v="hard" data-key="2">😐 '+T('겨우/부분','Barely / partly')+' <span class="kbd">[2]</span></button>'+
  '<button class="btn bad" data-act="grade" data-v="wrong" data-key="3">❌ '+T('틀렸다','Missed')+' <span class="kbd">[3]</span></button></div>';
 }
 app.innerHTML=h;
}
function cardsDone(){
 var r=CS.res,n=r.length,ok=r.filter(function(x){return x.g==='right'}).length;
 var over=r.filter(function(x){return x.pred===3&&x.g==='wrong'}).length;
 var under=r.filter(function(x){return x.pred===1&&x.g==='right'}).length;
 app.innerHTML='<h1>'+T('세션 완료 🎉','Session complete 🎉')+'</h1><div class="grid"><div class="card stat"><div class="big">'+n+'</div>'+T('본 카드','Cards seen')+'</div><div class="card stat"><div class="big">'+(n?pct(ok/n):0)+'%</div>'+T('한 번에 맞춤','Right first time')+'</div><div class="card stat"><div class="big">'+over+'</div>'+T('착각(알겠다→틀림)','Illusions (knew it, missed)')+'</div><div class="card stat"><div class="big">'+under+'</div>'+T('겸손(모르겠다→맞음)','Underrated (no idea, got it)')+'</div></div>'+
 '<div class="callout '+(over>0?'warn':'ok')+'">'+(over>0?T('<b>착각 '+over+'건:</b> “알겠다”고 느꼈지만 틀린 카드는 내일 다시 나옵니다. 익숙함(읽은 느낌)과 인출 능력은 다른 것입니다.','<b>'+over+' illusion(s):</b> cards you felt sure about but missed return tomorrow. Familiarity is not the same as being able to retrieve.'):T('<b>예측이 잘 맞았습니다.</b> 아는 것과 모르는 것을 구분하는 감각이 좋습니다.','<b>Your predictions were accurate.</b> You can tell what you know from what you don\'t.'))+'</div>'+
 '<div class="row"><a class="btn pri" href="#/cards" data-act="again">'+T('다시 설정','Set up again')+'</a><a class="btn" href="#/stats">'+T('내 기록','My stats')+'</a></div>';
 CS=null;
}

/* ---------- quiz ---------- */
function allQ(scope){
 var out=[];
 AP.chapters.forEach(function(c){
  if(scope!=='all'&&scope!=='weak'&&String(c.id)!==String(scope))return;
  c.quiz.forEach(function(q,i){out.push({id:c.id+':'+i,ch:c.id,qi:i})});
 });
 return out;
}
function quiz(arg){
 if(!QS){
  var opts='<option value="all">'+T('전체 섞어 풀기 (인터리빙)','All chapters mixed (interleaving)')+'</option><option value="weak">'+T('약점 우선 (오답·착각 문항)','Weak spots first (missed / illusion items)')+'</option>';
  AP.chapters.forEach(function(c){opts+='<option value="'+c.id+'">Ch.'+c.id+' '+esc(cTitle(c))+'</option>'});
  var wn=Object.keys(S.wrong).filter(function(k){return S.wrong[k]>0}).length;
  app.innerHTML='<h1>'+T('확신도 퀴즈','Confidence quiz')+'</h1><p class="sub">'+T('답을 고른 뒤 <b>얼마나 확신하는지</b>를 함께 표시합니다. “확신했는데 틀림”이 가장 값진 학습 신호입니다.','Pick an answer, then rate <b>how sure you are</b>. "Sure but wrong" is the most valuable learning signal.')+'</p>'+
  '<div class="card"><div class="row"><label>'+T('범위','Scope')+' <select id="scope">'+opts+'</select></label>'+
  '<label>'+T('문항 수','Items')+' <select id="cnt"><option>5</option><option selected>10</option><option>20</option></select></label></div>'+
  '<p class="small">'+T('착각 노트에 쌓인 문항: '+wn+'개','Items in your illusion notes: '+wn)+'</p><button class="btn pri" data-act="startQuiz">'+T('시작','Start')+'</button></div>';
  $('#scope').value=arg||'all';return;
 }
 if(QS.i>=QS.q.length)return quizDone();
 var it=QS.q[QS.i],q=getQ(it.ch,it.qi),CF=conf();
 var h='<div class="row"><span class="pill">'+(QS.i+1)+' / '+QS.q.length+'</span><span class="pill b">'+esc(chTitle(it.ch))+'</span></div><div class="bar" style="margin:8px 0"><i style="width:'+pct(QS.i/QS.q.length)+'%"></i></div>'+
 '<div class="card"><b>'+esc(q.q)+'</b><div class="opts">';
 it.idx.forEach(function(oi,i){
  var cls='opt';
  if(QS.done){if(i===it.right)cls+=' right';else if(i===QS.sel)cls+=' wrong'}else if(i===QS.sel)cls+=' sel';
  h+='<button class="'+cls+'" data-act="pick" data-v="'+i+'"'+(QS.done?' disabled':'')+'>'+esc(q.o[oi])+'</button>';
 });
 h+='</div>';
 if(!QS.done){
  h+='<p class="small">'+T('① 답을 고르고 ② 확신도를 눌러 제출','① Choose an answer, ② press a confidence level to submit')+'</p><div class="row">'+
  [1,2,3].map(function(k){return '<button class="btn" data-act="conf" data-v="'+k+'" '+(QS.sel==null?'disabled':'')+'>'+['🎲','🤷','🎯'][k-1]+' '+CF[k].l+'</button>'}).join('')+'</div>';
 }else{
  var ok=QS.sel===it.right,cf=QS.conf,msg;
  if(ok&&cf===3)msg=['ok',T('확신 + 정답. 잘 알고 있습니다. 이 문항은 간격을 늘려 다시 봅니다.','Sure and correct. You know this well.')];
  else if(ok&&cf===1)msg=['warn',T('찍었는데 맞았습니다. 운일 수 있으니 해설을 읽고 근거를 확인하세요.','A lucky guess? Read the explanation and confirm your reasoning.')];
  else if(ok)msg=['ok',T('정답입니다. 확신이 조금 부족했으니 근거를 말로 설명해 보세요.','Correct. Your confidence was low, so try explaining why out loud.')];
  else if(cf===3)msg=['bad',T('확신했는데 틀렸습니다 — 가장 위험한 “착각”입니다. 착각 노트에 저장했고 약점 퀴즈에 우선 출제됩니다.','Sure but wrong: the most dangerous illusion. Saved to your illusion notes and prioritized in weak-spot quizzes.')];
  else if(cf===2)msg=['warn',T('반반이었는데 틀렸습니다. 해설을 읽고 헷갈린 지점을 짚어 보세요.','You were unsure and missed it. Read the explanation and pin down the confusion.')];
  else msg=['callout',T('모르는 부분을 정확히 알았습니다. 이것도 메타인지입니다.','You correctly knew that you didn\'t know. That is metacognition too.')];
  h+='<div class="callout '+(msg[0]==='callout'?'':msg[0])+'"><b>'+(ok?T('정답','Correct'):T('오답','Incorrect'))+'</b> · '+msg[1]+'</div><div class="callout"><b>'+T('해설','Why')+'</b> '+esc(q.w)+'</div><button class="btn pri" data-act="nextQ">'+(QS.i+1>=QS.q.length?T('결과 보기','See results'):T('다음','Next'))+'</button>';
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
 }).join('')+'</div><div class="small"><span class="key" style="background:var(--mute)"></span>'+T('내가 말한 확신 수준','Confidence you stated')+' &nbsp; <span class="key" style="background:var(--pri)"></span>'+T('실제 정답률 (아래 막대가 위 막대보다 짧으면 과신)','Actual accuracy (lower bar shorter than upper = overconfident)')+'</div>';
}
function quizDone(){
 var r=QS.res,n=r.length,ok=r.filter(function(x){return x.ok}).length,CF=conf();
 var bad=r.filter(function(x){return !x.ok&&x.c===3});
 var rows=calibRows(r.map(function(x){return {c:x.c,ok:x.ok}}),CF);
 var avgc=r.reduce(function(s,x){return s+CF[x.c].p},0)/n,gap=avgc-ok/n;
 var h='<h1>'+T('퀴즈 결과','Quiz results')+'</h1><div class="grid"><div class="card stat"><div class="big">'+ok+' / '+n+'</div>'+T('정답','Correct')+'</div><div class="card stat"><div class="big">'+(gap>0?'+':'')+pct(gap)+T('%p','pp')+'</div>'+T('보정 오차','Calibration gap')+'<div class="small">'+T('+면 과신, −면 과소평가','+ means overconfident, − underconfident')+'</div></div><div class="card stat"><div class="big">'+bad.length+'</div>'+T('확신 오답(착각)','Sure but wrong')+'</div></div>'+
 '<h2>'+T('확신도별 실제 정답률','Actual accuracy by confidence')+'</h2><div class="card">'+calibHtml(rows)+'</div>';
 if(bad.length)h+='<h2>'+T('착각 노트 (확신했는데 틀림)','Illusion notes (sure but wrong)')+'</h2>'+bad.map(function(x){var q=getQ(x.ch,x.qi);return '<div class="callout bad"><b>'+esc(q.q)+'</b><br>'+T('정답: ','Answer: ')+esc(q.o[q.a])+'<br><span class="small">'+esc(q.w)+'</span></div>'}).join('');
 else h+='<div class="callout ok">'+T('확신 오답이 없습니다. 아는 것과 모르는 것을 잘 구분했습니다.','No sure-but-wrong answers. You separated what you know from what you don\'t.')+'</div>';
 h+='<div class="row" style="margin-top:12px"><a class="btn pri" href="#/quiz" data-act="again">'+T('다시','Again')+'</a><a class="btn" href="#/stats">'+T('내 기록','My stats')+'</a></div>';
 app.innerHTML=h;QS=null;
}

/* ---------- recall ---------- */
function recall(arg){
 if(!RS){
  var opts='';AP.chapters.forEach(function(c){opts+='<option value="'+c.id+'">Ch.'+c.id+' '+esc(cTitle(c))+'</option>'});
  app.innerHTML='<h1>'+T('백지 복습 (Brain Dump)','Blank-page recall (brain dump)')+'</h1><p class="sub">'+T('교재를 덮고, 섹션 제목만 보고 아는 것을 모두 써 봅니다. 그 후 핵심 포인트와 대조해 <b>예측 점수와 실제 점수의 차이</b>를 확인합니다.','Close the book and write everything you know from the section title alone. Then compare with the key points and see the <b>gap between predicted and actual score</b>.')+'</p>'+
  '<div class="card"><label>'+T('챕터','Chapter')+' <select id="rc">'+opts+'</select></label> <label>'+T('섹션','Section')+' <select id="rs"></select></label><div style="margin-top:10px"><button class="btn pri" data-act="startRecall">'+T('시작','Start')+'</button></div></div>'+
  '<div class="callout">💡 '+T('<b>파인만 방식:</b> 전문용어를 줄이고 “중학생에게 설명하듯” 쓰면 이해의 빈틈이 바로 드러납니다.','<b>Feynman method:</b> write as if explaining to a middle schooler with minimal jargon; gaps in understanding show up immediately.')+'</div>';
  var fill=function(){var c=CH[+$('#rc').value];$('#rs').innerHTML=secsOf(c).map(function(s,i){return '<option value="'+i+'">'+esc(s.n+' '+s.title)+'</option>'}).join('')};
  $('#rc').addEventListener('change',fill);$('#rc').value=arg||S.last||1;fill();return;
 }
 var c=CH[RS.ch],s=secsOf(c)[RS.si];
 var h='<div class="row"><span class="pill">Ch.'+c.id+'</span><b>'+esc(s.n+' '+s.title)+'</b> <span class="small">'+esc(s.sub)+'</span></div>';
 if(RS.step===1){
  h+='<div class="card"><h3>'+T('① 예측: 이 섹션을 얼마나 설명할 수 있을까요?','① Predict: how much of this section could you explain?')+'</h3><input type="range" id="pr" min="0" max="100" step="5" value="50"><div class="row"><b id="prv">50%</b><span class="small">'+T('핵심 포인트 중 몇 %를 쓸 수 있을지 예상','Estimate what % of the key points you can write')+'</span></div><button class="btn pri" data-act="rc2" style="margin-top:8px">'+T('예측 확정, 쓰기 시작','Lock in prediction and start writing')+'</button></div>';
 }else if(RS.step===2){
  h+='<div class="card"><h3>'+T('② 백지에 쓰기','② Write from memory')+'</h3><p class="small">'+T('책을 보지 말고 기억나는 것을 모두 적으세요. 구조·순서·원인-결과까지 써 보면 좋습니다. (예측 '+RS.pred+'%)','Don\'t look at the book. Write everything you remember, including structure, order, and cause and effect. (Predicted '+RS.pred+'%)')+'</p><textarea id="ta" placeholder="'+T('여기에 씁니다. 저장되지 않고 이 화면에서만 사용됩니다.','Write here. Nothing is saved; it stays on this screen only.')+'"></textarea><button class="btn pri" data-act="rc3" style="margin-top:8px">'+T('다 썼다 → 정답과 대조','Done: compare with the key points')+'</button></div>';
 }else{
  h+='<div class="card"><h3>'+T('③ 대조: 내가 쓴 것에 포함된 항목을 체크하세요','③ Compare: tick the points you covered')+'</h3>'+(s.an?'<div class="callout"><b>'+T('비유','Analogy')+'</b> '+esc(s.an)+'</div>':'')+
  s.pts.map(function(p){return '<label class="cb"><input type="checkbox" class="ck"><span>'+esc(p)+'</span></label>'}).join('')+
  '<button class="btn pri" data-act="rc4" style="margin-top:8px">'+T('채점','Score')+'</button></div>';
 }
 app.innerHTML=h;
 if(RS.step===1){$('#pr').addEventListener('input',function(){$('#prv').textContent=this.value+'%'})}
}

/* ---------- mnemonics ---------- */
function mnem(){
 var rs=rootsOf();
 var h='<h1>'+T('암기법 모음','Mnemonics')+'</h1><p class="sub">'+T('이 앱의 암기법은 크게 세 갈래입니다: <b>① 기억술(두문자·이야기)</b> <b>② 의학용어 어근</b> <b>③ 인출 연습(카드·백지)</b>.','There are three families: <b>① mnemonics (acronyms, stories)</b>, <b>② medical word roots</b>, <b>③ retrieval practice (cards, blank page)</b>.')+'</p>'+
 '<div class="callout ok"><b>'+T('의학용어 어근 (','Medical word roots (')+AP.roots.length+')</b> — '+T('용어를 통째로 외우지 말고 조각(접두사·어근·접미사)으로 쪼개면 모르는 단어도 추측할 수 있습니다. ','Split terms into prefix, root, and suffix instead of memorizing whole words; you can then guess unfamiliar terms. ')+'<button class="btn sm pri" data-act="goCards" data-v="0">'+T('어근 카드 학습','Study root cards')+'</button></div>'+
 '<div class="card"><table><tr><th>'+T('어근','Root')+'</th><th>'+T('뜻 / 예','Meaning / example')+'</th></tr>'+rs.map(function(r){return '<tr><td><b>'+esc(r[0])+'</b></td><td>'+esc(r[1])+'</td></tr>'}).join('')+'</table></div>'+
 '<h2>'+T('챕터별 기억술','Mnemonics by chapter')+'</h2>';
 AP.chapters.forEach(function(c){mnemOf(c).forEach(function(m){h+='<div class="callout"><span class="pill">Ch.'+c.id+'</span> <b>'+esc(m[0])+'</b><br>'+esc(m[1])+'</div>'})});
 h+='<h2>'+T('직접 만드는 기억술 4단계','Make your own mnemonic in 4 steps')+'</h2><div class="card"><ol>'+
 '<li>'+T('<b>뼈대</b>: 외울 목록이 몇 개인지 먼저 센다 (예: 뇌신경 12쌍).','<b>Frame</b>: count the items first (e.g. 12 cranial nerves).')+'</li>'+
 '<li>'+T('<b>변환</b>: 첫 글자 → 문장/이름/노래로 바꾼다 (두문자).','<b>Convert</b>: turn first letters into a sentence, name, or song (acronym).')+'</li>'+
 '<li>'+T('<b>장면</b>: 몸의 위치와 연결한다 (위→아래 순서, 해당 부위 상상).','<b>Scene</b>: link it to body locations (top to bottom, picture the region).')+'</li>'+
 '<li>'+T('<b>인출</b>: 다음 날 백지에 써 본다. 틀린 부분만 장면을 수정한다.','<b>Retrieve</b>: write it from memory the next day and fix only the parts you missed.')+'</li></ol></div>';
 app.innerHTML=h;
}

/* ---------- stats ---------- */
function stats(){
 var jolLog=S.jol.map(function(e){return {c:e.p,ok:e.ok>=1}});
 var qLog=S.qlog.map(function(e){return {c:e.c,ok:e.ok}});
 var h='<h1>'+T('내 기록','My stats')+'</h1><p class="sub">'+T('모든 기록은 이 브라우저(localStorage)에만 저장됩니다. 기기를 바꿀 땐 아래에서 내보내기/가져오기를 하세요.','All records stay in this browser (localStorage). Use export/import below to move to another device.')+'</p>';
 h+='<h2>🧭 '+T('카드 예측 보정 (JOL)','Card prediction calibration (JOL)')+'</h2><div class="card">'+(jolLog.length?calibHtml(calibRows(jolLog,jolL())):'<span class="small">'+T('카드를 학습하면 표시됩니다.','Appears after you study cards.')+'</span>')+'</div>';
 h+='<h2>🧭 '+T('퀴즈 확신도 보정','Quiz confidence calibration')+'</h2><div class="card">'+(qLog.length?calibHtml(calibRows(qLog,conf())):'<span class="small">'+T('퀴즈를 풀면 표시됩니다.','Appears after you take a quiz.')+'</span>')+'</div>';
 if(S.recall.length){
  var last=S.recall.slice(-10),gap=last.reduce(function(s,e){return s+(e.pred-e.score)},0)/last.length;
  h+='<h2>🧭 '+T('백지 복습: 예측 vs 실제','Blank-page recall: predicted vs actual')+'</h2><div class="card">'+T('최근 '+last.length+'회 평균 예측-실제 차이 ','Average predicted minus actual over the last '+last.length+': ')+'<b>'+(gap>0?'+':'')+Math.round(gap)+T('%p','pp')+'</b> '+(gap>10?T('(과신 경향)','(overconfident)'):gap<-10?T('(과소평가 경향)','(underconfident)'):T('(비교적 정확)','(fairly accurate)'))+'<table style="margin-top:8px"><tr><th>'+T('섹션','Section')+'</th><th>'+T('예측','Predicted')+'</th><th>'+T('실제','Actual')+'</th></tr>'+last.slice().reverse().map(function(e){return '<tr><td>'+esc(e.sec)+'</td><td>'+e.pred+'%</td><td>'+e.score+'%</td></tr>'}).join('')+'</table></div>';
 }
 h+='<h2>'+T('챕터별 현황','Progress by chapter')+'</h2><div class="card"><table><tr><th>'+T('챕터','Chapter')+'</th><th>'+T('카드 숙달','Card mastery')+'</th><th>'+T('퀴즈 정답률','Quiz accuracy')+'</th><th>'+T('착각','Illusions')+'</th></tr>';
 AP.chapters.forEach(function(c){
  var qs=S.qlog.filter(function(e){return e.ch===c.id}),ok=qs.filter(function(e){return e.ok}).length;
  var bad=qs.filter(function(e){return !e.ok&&e.c===3}).length;
  h+='<tr><td><a href="#/learn/'+c.id+'">Ch.'+c.id+' '+esc(cTitle(c))+'</a></td><td>'+pct(chMastery(c.id))+'%</td><td>'+(qs.length?pct(ok/qs.length)+'% ('+qs.length+')':'—')+'</td><td>'+(bad?'<span class="pill r">'+bad+'</span>':'')+'</td></tr>';
 });
 h+='</table></div>';
 var wk=Object.keys(S.wrong).filter(function(k){return S.wrong[k]>0});
 h+='<h2>'+T('착각 노트 (오답 누적 문항)','Illusion notes (items you keep missing)')+'</h2>';
 if(!wk.length)h+='<div class="card small">'+T('아직 없습니다.','None yet.')+'</div>';
 else{wk.slice(0,30).forEach(function(k){var p=k.split(':'),ch=+p[0],qi=+p[1];if(!CH[ch]||!CH[ch].quiz[qi])return;var q=getQ(ch,qi);h+='<div class="callout bad"><span class="pill">Ch.'+ch+'</span> <b>'+esc(q.q)+'</b><br>'+T('정답: ','Answer: ')+esc(q.o[q.a])+'<br><span class="small">'+esc(q.w)+'</span></div>'});}
 h+='<h2>'+T('데이터','Data')+'</h2><div class="row"><button class="btn" data-act="export">'+T('내보내기(JSON)','Export (JSON)')+'</button><label class="btn">'+T('가져오기','Import')+'<input type="file" id="imp" accept="application/json" hidden></label><button class="btn bad" data-act="reset">'+T('모두 초기화','Reset everything')+'</button></div>';
 app.innerHTML=h;
 $('#imp').addEventListener('change',function(e){var f=e.target.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var o=JSON.parse(r.result);if(!o||typeof o!=='object'||!o.cards)throw 0;var keep=S.lang;S=Object.assign(def(),o);S.lang=keep;save();alert(T('가져왔습니다.','Imported.'));stats()}catch(x){alert(T('올바른 기록 파일이 아닙니다.','Not a valid records file.'))}};r.readAsText(f)});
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
  if(!q.length){alert(T('지금 학습할 카드가 없습니다. “벼락치기”를 켜거나 다른 덱을 고르세요.','No cards to study right now. Turn on "cramming" or choose another deck.'));return}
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
  pool=pool.slice(0,cnt).map(function(q){var idx=shuffle([0,1,2,3]);return {id:q.id,ch:q.ch,qi:q.qi,idx:idx,right:idx.indexOf(CH[q.ch].quiz[q.qi][2])}});
  QS={q:pool,i:0,sel:null,done:false,conf:0,res:[]};quiz();
 },
 pick:function(t){if(QS.done)return;QS.sel=+t.dataset.v;quiz()},
 conf:function(t){
  var q=QS.q[QS.i],ok=QS.sel===q.right,c=+t.dataset.v;QS.conf=c;QS.done=true;
  QS.res.push({ok:ok,c:c,ch:q.ch,qi:q.qi});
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
  var score=Math.round(k/n*100),c=CH[RS.ch],s=secsOf(c)[RS.si],gap=RS.pred-score;
  S.recall.push({sec:s.n+' '+s.title,pred:RS.pred,score:score,t:Date.now()});touch();
  var miss=[];cks.forEach(function(c,i){if(!c.checked)miss.push(s.pts[i])});
  app.innerHTML='<h1>'+T('결과','Result')+'</h1><div class="grid"><div class="card stat"><div class="big">'+RS.pred+'%</div>'+T('예측','Predicted')+'</div><div class="card stat"><div class="big">'+score+'%</div>'+T('실제','Actual')+'</div><div class="card stat"><div class="big">'+(gap>0?'+':'')+gap+T('%p','pp')+'</div>'+T('차이','Gap')+'</div></div>'+
  '<div class="callout '+(gap>15?'warn':'ok')+'">'+(gap>15?T('<b>과신:</b> 읽으면 익숙해서 “안다”고 느끼지만, 꺼내 쓰는 능력은 그보다 낮았습니다. 내일 이 섹션만 다시 백지 복습을 해 보세요.','<b>Overconfident:</b> rereading feels familiar, but your recall was lower. Redo this section tomorrow.'):gap<-15?T('<b>과소평가:</b> 생각보다 많이 알고 있습니다. 자신감을 가져도 됩니다.','<b>Underconfident:</b> you know more than you thought.'):T('<b>예측이 정확합니다.</b> 메타인지가 잘 작동하고 있습니다.','<b>Accurate prediction.</b> Your metacognition is working well.'))+'</div>'+
  (miss.length?'<h2>'+T('빠뜨린 것 (내일 다시)','Missed points (review tomorrow)')+'</h2><ul class="pts">'+miss.map(function(m){return '<li>'+esc(m)+'</li>'}).join('')+'</ul>':'<div class="callout ok">'+T('모두 떠올렸습니다!','You recalled everything!')+'</div>')+
  '<div class="row"><a class="btn pri" href="#/recall" data-act="again">'+T('다른 섹션','Another section')+'</a><a class="btn" href="#/learn/'+RS.ch+'">'+T('챕터로','Back to chapter')+'</a></div>';
  RS=null;
 },
 export:function(){var b=new Blob([JSON.stringify(S)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='ap-study-'+dayStr()+'.json';a.click()},
 reset:function(){if(confirm(T('모든 학습 기록을 삭제할까요? 되돌릴 수 없습니다.','Delete all study records? This cannot be undone.'))){var keep=S.lang;S=def();S.lang=keep;save();stats()}}
};
document.addEventListener('click',function(e){
 var t=e.target.closest('[data-act]');if(!t||t.disabled)return;
 var f=A[t.dataset.act];if(f){f(t,e)}
});
$('#lang').addEventListener('click',function(){S.lang=isEn()?'ko':'en';save();route()});
document.addEventListener('keydown',function(e){
 if(!CS||/INPUT|TEXTAREA|SELECT/.test((e.target.tagName||'')))return;
 var b=document.querySelector('[data-key="'+e.key+'"]');if(b)b.click();
});
route();
})();
