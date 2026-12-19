import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('STD O2 Shanghai teaching calendar across both terms',()=>{
 const window={};
 vm.runInNewContext(readFileSync(new URL('../线上版/public/study-plan.js',import.meta.url),'utf8'),{window});
 const start=Date.parse('2026-10-12T00:00:00+08:00');
 const weeks='1 2 3 4 5 6 CW Break 8 9 10 11 12 13 14 Exam Break Break Break 1 2 3 4 5 6 CW 8 9 10 Break 11 12 13 14 Exam'.split(' ');
 assert.equal(window.stdO2Period(new Date(start-1)),null);
 weeks.forEach((w,i)=>{
   for(const offset of [0,604799999]){
     const actual=window.stdO2Period(new Date(start+i*604800000+offset));
     assert.equal(actual.label,'Term '+(i<19?1:2)+' · '+(+w?'Week '+w:w));
     assert.equal(actual.week,+w||null);
   }
 });
 assert.equal(window.stdO2Period(new Date(start+weeks.length*604800000)),null);
});
