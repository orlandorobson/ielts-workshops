import assert from 'node:assert/strict';
import {words,families,accuracy,normalise} from './fluency-content.js';
assert.equal(words.length,12);assert.equal(families.length,8);
assert.equal(accuracy('students','students'),100);
assert(accuracy('studnets','students')<100);
assert.equal(accuracy('','students'),0);
assert.equal(normalise('  students   students\n'),'students students');
assert.equal(accuracy('students students students students','students students students students students')<100,true);
for(const f of families){for(const k of ['id','title','cluster','model','variation','stem','ending','cue','adapt','produce','example'])assert(f[k],`${f.id}: ${k}`);assert.equal(f.stem+f.ending,f.model);}
assert.equal(new Set(families.map(f=>f.id)).size,8);
assert(families.some(f=>f.task===1));assert(families.some(f=>f.task===2));
console.log('Passed: fluency models, sentence completions, repetition accuracy and content integrity.');
