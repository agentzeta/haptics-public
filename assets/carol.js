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
