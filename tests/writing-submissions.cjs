// Run with Playwright installed: NODE_PATH=/path/to/node_modules node tests/writing-submissions.cjs
// All Formspree requests are intercepted; no student/test records are sent.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const base = process.env.PORTAL_BASE || 'http://127.0.0.1:8017';
(async () => {
 const browser = await chromium.launch({headless:true,...(process.env.CHROME_EXECUTABLE ? {executablePath:process.env.CHROME_EXECUTABLE} : {channel:'chrome'})});
 try {
 const page = await browser.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 const url=base+'/writing/task-2/submit/';
 let now=Date.UTC(2026,0,1);
 const advance=async seconds=>{now+=seconds*1000;await page.clock.setFixedTime(new Date(now));};
 await advance(0);
 const expectClock=async expected=>{await page.waitForFunction(value=>document.querySelector('#elapsed-time').textContent===value,expected);};
 const value=name=>page.locator(`[name=${name}]`).inputValue();
 const open=async suffix=>{await page.goto(url+suffix);await page.waitForFunction(()=>!document.querySelector('#submission-fields').disabled);};
 await open(''); assert.equal(await page.locator('[role=tab][aria-selected=true]').textContent(),'Task 2');
 assert.equal(await page.locator('#question-id option').count(),11);
 await page.selectOption('#question-id','T2-01'); await page.fill('#student-name','Not writing yet'); await page.locator('#student-response').focus();
 await advance(60); await expectClock('00:00'); assert.equal(await value('elapsed_seconds'),'');
 await page.fill('#student-response','Task two draft'); await advance(65); await expectClock('01:05');
 await page.getByRole('tab',{name:'Academic Task 1',exact:true}).click();
 for(const id of ['LG01','BC01','PC01','TB01','MP01','PR01','CB01']) {
  await page.selectOption('#question-id',id);
  assert.match(await page.locator('#selected-question').textContent(),/Write at least 150 words/);
  assert.ok(await page.locator('#selected-question svg, #selected-question table').count());
 }
 await page.selectOption('#question-id','LG01'); await page.fill('#student-response','Line draft'); await advance(12); await expectClock('00:12');
 await page.selectOption('#question-id','BC01'); assert.equal(await page.inputValue('#student-response'),''); await expectClock('00:00');
 await page.fill('#student-response','Bar draft'); await advance(10); await expectClock('00:10'); await page.selectOption('#question-id','LG01'); assert.equal(await page.inputValue('#student-response'),'Line draft'); await expectClock('00:22');
 await advance(3); await page.reload(); await page.waitForFunction(()=>!document.querySelector('#submission-fields').disabled); assert.equal(await page.inputValue('#student-response'),'Line draft'); await expectClock('00:25');
 await page.getByRole('tab',{name:'General Training Task 1'}).click();
 const salutations=['Dear Sir or Madam,','Dear Sir or Madam,','Dear Mr or Ms Brown,','Dear Alex,','Dear Sam,','Dear Jamie,'];
 for(let i=0;i<6;i++){await page.selectOption('#question-id',`GT0${i+1}`);assert.ok((await page.locator('#selected-question').textContent()).endsWith(salutations[i]));}
 await page.getByRole('tab',{name:'Task 2',exact:true}).click(); assert.equal(await page.inputValue('#student-response'),'Task two draft'); await expectClock('01:30');
 // Keyboard tab activation, arrow wrapping, Home/End.
 await page.locator('#tab-task-2').focus(); await page.keyboard.press('ArrowRight'); assert.equal(await page.locator('[role=tab][aria-selected=true]').getAttribute('data-task'),'academic-task-1');
 await page.keyboard.press('End'); assert.equal(await page.locator('[role=tab][aria-selected=true]').getAttribute('data-task'),'task-2');
 assert.equal(await page.locator('#within-time, #over-time, #actual-minutes').count(),0);
 for(const [task,id,limit] of [['academic-task-1','MP01',20],['general-task-1','GT03',20],['task-2','T2-02',40]]) {
  await open(`?task=${task}&question=${id}`);
  await page.check('[name=eligibility_status][value="Current Polyglot Salalah IELTS student"]');
  await page.check('[name=independent_writing_confirmed]'); await page.check('#time-commitment');
  await page.fill('#student-response','A short diagnostic answer is allowed.'); await page.fill('#student-name','Test Student'); await page.fill('#whatsapp-number','+968 9999 9999');
  await expectClock('00:00'); await advance(limit*60); await expectClock(`${limit}:00`);
  assert.equal(await value('time_limit_exceeded'),'false');
  await advance(450); await expectClock(`${limit+7}:30`);
  assert.equal(await value('time_limit_exceeded'),'true');
  assert.equal(await page.getByRole('button',{name:'Submit my writing'}).isEnabled(),true);
  let payload; let requests=0;
  const readPayload=async route=>Object.fromEntries(await new Response(route.request().postDataBuffer(),{headers:{'content-type':route.request().headers()['content-type']}}).formData());
  await page.route('https://formspree.io/**',async route=>{requests++;payload=await readPayload(route);await route.fulfill({status:503,body:'unavailable'});});
  await page.getByRole('button',{name:'Submit my writing'}).click(); await page.waitForFunction(()=>document.querySelector('#submission-status').dataset.error==='true');
  assert.equal(await page.inputValue('#student-response'),'A short diagnostic answer is allowed.');
  assert.equal(payload.task_type,task); assert.equal(payload.question_id,id);
  assert.equal(payload.elapsed_seconds,String(limit*60+450)); assert.equal(payload.elapsed_time,`${limit+7}:30`);
  assert.equal(payload.actual_minutes,(limit+7.5).toFixed(2)); assert.equal(payload.overrun_minutes,'7.50');
  assert.equal(payload.completion_time_status,`Longer than ${limit} minutes`); assert.equal(payload.time_limit_exceeded,'true');
  assert.match(payload.time_measurement,/Website timing/); assert.ok(payload.question_text);
  assert.equal(payload.time_attempt_confirmed,'Confirmed');
  assert.equal(payload[limit===40?'forty_minute_attempt_confirmed':'twenty_minute_attempt_confirmed'],'Confirmed');
  await advance(15); await expectClock(`${limit+7}:30`);
  await page.unroute('https://formspree.io/**');
  await page.route('https://formspree.io/**',async route=>{requests++;assert.deepEqual({...await readPayload(route),submitted_at:payload.submitted_at},payload);await route.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'});});
  await page.getByRole('button',{name:'Submit my writing'}).click(); await page.locator('#submission-confirmation').waitFor({state:'visible'}); assert.equal(requests,2);
  await page.unroute('https://formspree.io/**');
  await open(`?task=${task}&question=${id}`); await expectClock('00:00'); assert.equal(await page.inputValue('#student-response'),'');
 }
 // Old self-reported drafts must not be submitted with invented timing.
 await page.evaluate(()=>{const key='ielts-writing-submissions-v1', state=JSON.parse(localStorage.getItem(key));state.drafts['task-2:T2-03']={student_response:'Legacy draft',completion_time_status:'Within 40 minutes',actual_minutes:'15'};localStorage.setItem(key,JSON.stringify(state));});
 await open('?task=task-2&question=T2-03'); await expectClock('00:00'); assert.equal(await value('actual_minutes'),''); assert.match(await value('time_measurement'),/Not measured/);
 await page.fill('#student-response','Legacy draft edited'); await advance(30); await expectClock('00:30'); assert.match(await value('time_measurement'),/Partial/);
 await open('?task=task-2&question=T2-04');
 await page.locator('#student-response').evaluate(el=>{el.value='Pasted response';el.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertFromPaste'}));});
 await advance(61); await expectClock('01:01'); assert.match(await value('time_measurement'),/pasted answer/);
 await open(''); assert.equal(await page.locator('[role=tab][aria-selected=true]').getAttribute('data-task'),'task-2');
 await open('?question_id=T2-03'); assert.equal(await page.inputValue('#question-id'),'T2-03');
 await open('?task=invalid&question=GT01'); assert.equal(await page.inputValue('#question-id'),'');
 await open('?task=academic-task-1&question=PR01');
 for(const width of [360,390,768,1280]){await page.setViewportSize({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
 await page.screenshot({path:path.join(os.tmpdir(),'ielts-academic-portal.png'),fullPage:true});
 await page.goto(base+'/writing/task-1/academic/');
 await page.locator('[data-select-task="MP01"]').click();
 const workshopLink=page.getByRole('link',{name:'Submit an answer to this task'});
 assert.match(await workshopLink.getAttribute('href'),/question=MP01/);
 await workshopLink.click();await page.waitForFunction(()=>!document.querySelector('#submission-fields').disabled);
 assert.equal(await page.inputValue('#question-id'),'MP01');
 // Storage denial must not disable the form.
 const noStorage=await browser.newContext(); await noStorage.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('denied');}}));
 const p=await noStorage.newPage();await p.goto(url);await p.waitForFunction(()=>!document.querySelector('#submission-fields').disabled);await p.selectOption('#question-id','T2-01');await p.fill('#student-response','Unsaved draft');assert.match(await p.locator('#draft-status').textContent(),/unavailable/);await noStorage.close();
 assert.deepEqual(errors,[]); console.log('PASS: all 3 submission paths, 7 full Academic visuals, 6 GT salutations, automatic elapsed time, legacy drafts, paste, timing boundaries, payloads, failure/retry, drafts/reload, keyboard, responsive layouts, legacy links and storage denial.');
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
