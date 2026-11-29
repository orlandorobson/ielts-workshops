import {words, families, normalise, accuracy} from './fluency-content.js';
const root=document.querySelector('#practice'), key='ielts-fluency-local-v1';
const saveBox=document.querySelector('#save-metrics'), record=document.querySelector('#metrics');
let metrics={count:0,matches:[],effort:[]}, saving=false, storageAvailable=true;
try { const saved=JSON.parse(localStorage.getItem(key)||'null'); if(saved?.enabled===true){saving=true;saveBox.checked=true;metrics={count:Number(saved.count)||0,matches:Array.isArray(saved.matches)?saved.matches.filter(Number.isFinite).slice(-100):[],effort:Array.isArray(saved.effort)?saved.effort.filter(Number.isFinite).slice(-100):[]};} } catch { storageAvailable=false; }
function displayMetrics(){record.textContent=storageAvailable?(saving?`${metrics.count} checked responses. ${metrics.matches.length?'Average model match: '+Math.round(metrics.matches.reduce((a,b)=>a+b,0)/metrics.matches.length)+'%. ':''}${metrics.effort.length?'Latest effort rating: '+metrics.effort.at(-1)+'/5.':''}`:'Local saving is off.'):'Local storage is unavailable. Practice still works; this session stays in memory.';}
function persist(){if(!saving)return;try{localStorage.setItem(key,JSON.stringify({...metrics,enabled:true}));}catch{storageAvailable=false;}displayMetrics();}
saveBox.onchange=()=>{saving=saveBox.checked;if(saving)persist();else{try{localStorage.removeItem(key);}catch{storageAvailable=false;}}displayMetrics();};
document.querySelector('#clear-metrics').onclick=()=>{metrics={count:0,matches:[],effort:[]};saving=false;saveBox.checked=false;try{localStorage.removeItem(key);}catch{storageAvailable=false;}displayMetrics();};displayMetrics();
const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
function btn(text,action){const n=el('button',text);n.type='button';n.onclick=action;return n;}
let route='words',item=0,stage=0,mixed=false;
const retrievalCues=['People studying at school or university','The -ing form of use','A number expressed out of 100','The usual amount: an ___ of six hours','Happening every week','Not the same','Facts or details','Having great value','More than one person','People you enjoy spending time with','The opposite of most','With each other'];
const wordStages=['Repeat ×5','Cluster','Mixed retrieval','In context'];
const sentenceStages=['Model','Copy','Complete','Adapt','Produce'];
function items(){return route==='words'?words:families.filter(f=>f.task===(route==='task1'?1:2));}
function render(moveFocus=false){
 root.replaceChildren(); const list=items(), data=list[item], stages=route==='words'?wordStages:sentenceStages;
 const title=el('h2',route==='words'?'Words & clusters':`Task ${route==='task1'?1:2} sentence families`);
 const select=el('select');select.id='family';select.hidden=mixed&&route==='words';list.forEach((f,i)=>{const o=el('option',route==='words'?f[0]:f.title);o.value=i;o.selected=i===item;select.append(o);});
 select.onchange=()=>{item=Number(select.value);stage=0;render(true);};const choose=el('label','Choose your practice');choose.htmlFor='family';choose.hidden=mixed&&route==='words';root.append(title,choose,select);
 if(route==='words')root.append(btn(mixed?'Leave mixed retrieval':'Start mixed retrieval',()=>{mixed=!mixed;stage=mixed?2:0;if(mixed)item=Math.floor(Math.random()*words.length);render(true);}));
 const nav=el('div');nav.className='stage-nav';nav.setAttribute('aria-label','Practice stages');
 stages.forEach((name,i)=>{const b=btn(name,()=>{stage=i;render(true);});if(i===stage)b.setAttribute('aria-current','step');nav.append(b);});root.append(nav);
 const card=el('div');card.className='card';const heading=el('h3',stages[stage]);card.append(heading);
 let expected='',prompt='',free=false,model='';
 if(route==='words'){
  const [word,cluster,sentence]=data;
  if(stage===0){expected=Array(5).fill(word).join(' ');model=expected;prompt='Type the word five times in one continuous line, with a space between words. Press Enter to check.';}
  if(stage===1){expected=cluster;model=cluster;prompt='Type this useful group of words.';}
  if(stage===2){expected=word;prompt=`Recall a practised word: ${retrievalCues[item]}.`;model='';}
  if(stage===3){expected=sentence;model=sentence;prompt='Use the familiar word in a complete sentence. Copy the model.';}
 }else{
  if(stage===0){model=data.model;prompt=`Read the complete sentence. Notice: ${data.cluster}. Then copy it or choose any stage.`;expected=data.model;}
  if(stage===1){model=data.variation;expected=model;prompt='Copy this variation of the pattern.';}
  if(stage===2){model=`${data.stem}_____`;expected=data.ending;prompt='Type only the missing ending. The complete sentence is available below.';}
  if(stage===3){prompt=data.cue;expected=data.adapt;free=true;}
  if(stage===4){prompt=data.produce;expected=data.example;free=true;}
 }
 card.append(el('p',prompt));if(model){const m=el('p',model);m.className='model';card.append(m);}
 if(data.note)card.append(el('p',data.note));
 const support=el('details');support.append(el('summary',free?'See one possible sentence':'See the correct wording'));
 support.append(el('p',route!=='words'&&stage===2?data.stem+data.ending:expected));card.append(support);
 const label=el('label',stage===2&&route!=='words'?'Type the missing ending':'Your typing');label.htmlFor='typing';const input=el('textarea');input.id='typing';input.spellcheck=false;input.autocomplete='off';input.setAttribute('autocapitalize','off');input.setAttribute('autocorrect','off');input.enterKeyHint='go';card.append(label,input);
 const feedback=el('div');feedback.className='feedback';feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');card.append(feedback);
 let checked=false, counted=false;
 function check(){
  const value=input.value;if(!value.trim()){feedback.textContent='Type something when you are ready, or move on freely.';return;}
  checked=true;
  if(free){feedback.textContent=`One possible sentence: ${expected} Your answer may be different. Check the meaning, complete verb and sentence ending. This response is not automatically graded.`;}
  else {const score=accuracy(value,expected);feedback.textContent=normalise(value)===normalise(expected)?'Matches the model. Repeat if you like, or press Enter to continue.':`Model match: ${score}%. Correct wording: ${expected} You can edit and check again, or continue.`;}
  if(!counted){counted=true;if(saving){metrics.count++;if(!free)metrics.matches=[...metrics.matches,accuracy(value,expected)].slice(-100);persist();}}
 }
 function next(){if(route==='words'&&mixed){item=(item+1+Math.floor(Math.random()*(list.length-1)))%list.length;stage=2;render(true);return;}if(stage<stages.length-1)stage++;else{stage=0;item=(item+1)%list.length;}render(true);}
 input.addEventListener('input',()=>{checked=false;});
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(checked)next();else check();}});
 const controls=el('div');controls.className='controls';controls.append(btn('Check / compare',check),btn('Repeat',()=>render(true)),btn('Continue →',next));card.append(controls);
 const effort=el('select');effort.id='effort';for(const [value,text] of [['','Optional: choose'],['1','1 · Very little'],['2','2 · A little'],['3','3 · Some'],['4','4 · Quite a lot'],['5','5 · A lot']]){const o=el('option',text);o.value=value;effort.append(o);}effort.onchange=()=>{if(effort.value&&saving){metrics.effort=[...metrics.effort,Number(effort.value)].slice(-100);persist();}};const effortLabel=el('label','How much effort did this need?');effortLabel.htmlFor='effort';card.append(effortLabel,effort);
 root.append(card);if(moveFocus)input.focus();
}
function navigate(){route=['words','task1','task2'].includes(location.hash.slice(1))?location.hash.slice(1):'words';item=0;stage=0;mixed=false;render();}
window.addEventListener('hashchange',navigate);navigate();
