// Original Web Audio arrangement of the traditional Jingle Bells refrain.
// Durations are in eighth notes. Each row lasts two bars in 4/4.
const phrases = [
  'E2 E2 E4 E2 E2 E4', 'E2 G2 C3 D1 E8',
  'F2 F2 F3 F1 F2 E2 E2 E1 E1', 'E2 D2 D2 E2 D4 G4',
  'E2 E2 E4 E2 E2 E4', 'E2 G2 C3 D1 E8',
  'F2 F2 F3 F1 F2 E2 E2 E1 E1', 'G2 G2 F2 D2 C8'
];
export const lyrics = [
  'Jingle bells, jingle bells', 'Jingle all the way',
  'Oh, what fun it is to ride', 'In a one-horse open sleigh!',
  'Jingle bells, jingle bells', 'Jingle all the way',
  'Oh, what fun it is to ride', 'In a one-horse open sleigh!'
];
export const notes = {C:523.25, D:587.33, E:659.26, F:698.46, G:783.99};
export const beat = 60 / 124;
let cursor = 0;
export const score = phrases.flatMap((row, line) => row.split(' ').map(token => {
  const event = {key:token[0], at:cursor, length:Number(token[1])/2, line};
  cursor += event.length;
  return event;
}));
export const duration = cursor * beat + 1.25;

function tone(ctx, bus, time, hz, volume, decay, pan) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const stereo = ctx.createStereoPanner();
  stereo.pan.value = pan;
  osc.frequency.value = hz;
  gain.gain.setValueAtTime(0,time);
  gain.gain.linearRampToValueAtTime(volume,time+0.009);
  gain.gain.exponentialRampToValueAtTime(0.00001,time+decay);
  osc.connect(gain).connect(stereo).connect(bus);
  osc.start(time);
  osc.stop(time+decay+0.01);
}
function bell(ctx, bus, time, hz, pan, sustain=1.5) {
  tone(ctx,bus,time,hz,.14,sustain,pan);
  tone(ctx,bus,time,hz*2.005,.036,.75,pan);
  tone(ctx,bus,time,hz*3.99,.02,.39,-pan);
  tone(ctx,bus,time,hz*5.43,.012,.19,pan);
}
const harmony = {
  C:[65.41,196,261.63,329.63], F:[87.31,174.61,220,261.63],
  G:[98,196,246.94,349.23]
};
export function arrange(ctx, bus, epoch) {
  for (const {at,key,length} of score) {
    bell(ctx,bus,epoch+at*beat,notes[key],at%2 ? .27 : -.27,1+length*.45);
  }
  const changes = ['C','C','C','C','F','C','G','G','C','C','C','C','F','C','G','C'];
  changes.forEach((chord,bar) => {
    const [bass,...triad] = harmony[chord];
    for(let i=0;i<4;i++) {
      const t=epoch+(bar*4+i)*beat;
      if(i%2===0) tone(ctx,bus,t,bass*(i===2 && bar!==15 ? 1.5 : 1),.135,.86,-.1);
      else triad.forEach((f,j)=>tone(ctx,bus,t+j*.014,f,.041,.73,.4-j*.4));
      for(const ratio of [1,1.37,1.62]) tone(ctx,bus,t,4150*ratio,.009,.135,i%2?.65:-.65);
    }
  });
}
export function chime(ctx,bus,key) {
  if(Object.hasOwn(notes,key)) bell(ctx,bus,ctx.currentTime,notes[key],0);
}

// Compact bell arrangements. Pitch is measured in semitones from middle C,
// and each duration is expressed in eighth notes.
function piece(title, bpm, meter, rows, chords, colour) {
  let at=0;
  const events=[];
  for (const [line,[,music]] of rows.entries()) {
    for(const pair of music.split(' ')) {
      const [pitch,eighths]=pair.split('/').map(Number);
      if(pitch!==99) events.push({at,length:eighths/2,line,hz:261.625565*2**(pitch/12),
        key: Object.keys(notes)[Math.round(((pitch%12+12)%12)/2.65)]});
      at+=eighths/2;
    }
  }
  return {title,beat:60/bpm,duration:at*60/bpm+1.5,score:events,lyrics:rows.map(r=>r[0]),meter,chords,colour};
}
const hallelujah=[
 ['Hallelujah!','99/2 14/2 9/1 11/1 9/2'],
 ['Hallelujah!','99/2 14/2 9/1 11/1 9/2'],
 ['Hallelujah, hallelujah','14/1 14/1 14/1 14/1 16/1 16/1 16/1 16/1'],
 ['Hallelujah!','18/2 16/1 14/1 16/2 99/2']
];
export const songs=[
 {title:'Jingle Bells',beat,duration,score,lyrics},
 piece('Hallelujah',106,4,[
   ...hallelujah,...hallelujah,
   ['For the Lord God omnipotent reigneth','9/1 9/1 14/2 14/2 13/1 11/1 9/2 7/1 6/1 4/2 2/2'],
   ...hallelujah.slice(0,3),['Hallelujah!','18/2 16/1 13/1 14/4']
 ],'D D DG A D D DG A D G D A DG D','brass'),
 piece('Silent Night',86,3,[
   ['Silent night, holy night','7/3 9/1 7/2 4/6 7/3 9/1 7/2 4/6'],
   ['All is calm, all is bright','14/4 14/2 11/6 12/4 12/2 7/6'],
   ['Round yon virgin, mother and child','9/4 9/2 12/3 11/1 9/2 7/3 9/1 7/2 4/6'],
   ['Holy infant so tender and mild','9/4 9/2 12/3 11/1 9/2 7/3 9/1 7/2 4/6'],
   ['Sleep in heavenly peace','14/4 14/2 17/3 14/1 11/2 12/6 16/6'],
   ['Sleep in heavenly peace','12/2 7/2 4/2 7/3 5/1 2/2 0/6 99/6']
 ],'C C C C G G C C F F C C F F C C G G C C C G C C','harp'),
 piece('Deck the Halls',136,4,[
   ['Deck the halls with boughs of holly','7/3 5/1 4/2 2/2 0/2 2/2 4/2 0/2'],
   ['Fa la la la la, la la la la','2/1 4/1 5/1 2/1 4/3 2/1 0/2 -1/2 0/4'],
   ['’Tis the season to be jolly','7/3 5/1 4/2 2/2 0/2 2/2 4/2 0/2'],
   ['Fa la la la la, la la la la','2/1 4/1 5/1 2/1 4/3 2/1 0/2 -1/2 0/4'],
   ['Don we now our gay apparel','2/3 4/1 5/2 2/2 4/3 5/1 7/2 2/2'],
   ['Fa la la, la la la, la la la','4/1 6/1 7/2 9/1 11/1 12/2 11/2 9/2 7/4'],
   ['Troll the ancient Yuletide carol','7/3 5/1 4/2 2/2 0/2 2/2 4/2 0/2'],
   ['Fa la la la la, la la la la','9/1 9/1 9/1 9/1 7/3 5/1 4/2 2/2 0/4']
 ],'C C GC GC C C GC GC G C D G C C F GC','dance')
];
export function perform(ctx,bus,epoch,song) {
  if(song===songs[0]) return arrange(ctx,bus,epoch);
  const {beat:b,meter,colour}=song;
  for(const {at,length,hz} of song.score) {
    const t=epoch+at*b;
    bell(ctx,bus,t,hz*(colour==='brass'?1:2),.12,.9+length*b);
    tone(ctx,bus,t,hz/2,.069,.72+length*b,-.17);
    if(colour==='brass') tone(ctx,bus,t,hz*1.5,.04,length*b+.23,.25);
  }
  const chords={...harmony,D:[73.42,220,293.66,369.99],A:[110,220,277.18,329.63]};
  song.chords.split(' ').forEach((bar,i)=>{
    for(let j=0;j<meter;j++) {
      const time=epoch+(i*meter+j)*b;
      const [bass,...triad]=chords[bar[Math.floor(j*bar.length/meter)]];
      if(j===0 || (j===2 && meter===4)) tone(ctx,bus,time,bass,.12,1.6,-.1);
      if(colour==='harp') bell(ctx,bus,time,triad[j],-.42,2.1);
      else triad.forEach((f,k)=>tone(ctx,bus,time+k*.012,f,.039,colour==='brass'?1.05:.58,.38-k*.4));
    }
  });
}
