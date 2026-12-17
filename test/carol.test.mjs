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

import { songs } from '../assets/carol.js';
import { route } from '../assets/dancers.js';
test('four carols have complete scores and matching backing lengths',()=>{
  assert.equal(new Set(songs.map(s=>s.title)).size,4);
  for(const s of songs){
    assert.ok(s.score.every(e=>s.lyrics[e.line] && e.length>0 && notes[e.key]));
    if(s.chords) assert.ok(Math.abs(s.chords.split(' ').length*s.meter*s.beat+1.5-s.duration)<.01);
  }
});
test('sleigh reverses only beyond the frame and returns',()=>{
  assert.equal(route(0).dir,1);
  assert.equal(route(20).dir,-1);
  assert.ok(Math.abs(route(40).x-route(0).x)<.001);
  assert.ok(route(10.39).x>1000 && route(10.41).x>1000);
});
