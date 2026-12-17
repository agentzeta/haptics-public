import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beat, duration, lyrics, notes, score } from '../assets/carol.js';

test('the refrain fits eight phrases with a ringing tail',()=>{
  assert.equal(lyrics.length,8);
  for(let i=0;i<8;i++){
    const row=score.filter(n=>n.line===i);
    assert.equal(row[0].at,8*i);
    assert.equal(row.reduce((n,e)=>n+e.length,0),8);
  }
  assert.ok(duration>64*beat && duration<33);
});
test('all melody notes can be played on the five ornaments',()=>{
  assert.equal(Object.keys(notes).length,5);
  assert.ok(score.every(n=>notes[n.key]>0));
  assert.equal(score.slice(0,10).map(n=>n.key).join(''),'EEEEEEEGCD');
  assert.equal(score.at(-1).key,'C');
});
