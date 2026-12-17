// Local pivots keep the standing foot grounded as weight transfers.
const costumes = [
  ['#68d5d3','#184c71','#7e3533','#ffbd87'],
  ['#fa5367','#800d32','#fff4df','#ffc194'],
  ['#c997ff','#502879','#462448','#c8784e']
];
function dancer(index,x,y,size) {
  const santa=index===1;
  const [light,dark,hair,skin]=costumes[index];
  const suit='url(#coat'+index+')';
  const limb=side=>`
    <g transform="scale(${side} 1)">
      <g class="leg">
        <path d="M13 -33L16 -9" stroke="${santa?dark:'#fff2da'}" stroke-width="12"/>
        ${santa?'':'<path d="M9 -21h12m-11 6h12" stroke="#d0445e" stroke-width="3"/>'}
        <path fill="#241732" d="M7 -15H23L24 -8Q33 -5 35 -11Q40 2 18 0H7Z"/>
        <path stroke="#f5bd61" stroke-width="2" d="M9 -13H21"/>
      </g>
    </g>`;
  const arm=side=>`
    <g transform="scale(${side} 1)">
      <g transform="translate(20 -62)">
        <g class="arm">
          <path d="M0 0Q11 11 25 5" fill="none" stroke="${suit}" stroke-width="15" stroke-linecap="round"/>
          <path fill="#2d1c3f" d="M23 -1Q27 -12 31 -4C43 -12 48 4 35 9L25 11Z"/>
          <path stroke="url(#fur)" stroke-width="7" d="M21 -3L26 13"/>
          <circle cx="37" cy="-8" r="5" fill="url(#brass)"/>
        </g>
      </g>
    </g>`;
  const beard=santa?`
    <path fill="url(#fur)" d="M-24 -89Q-34 -70 -22 -65Q-22 -57 -12 -56Q-6 -44 5 -48Q19 -50 20 -60Q33 -62 24 -90Q7 -67 -24 -89"/>
    <ellipse cy="-77" rx="5" ry="4" fill="#702744"/>
    <path fill="#fff9e8" d="M0 -85Q-10 -90 -21 -78Q-9 -75 0 -81Q10 -75 21 -78Q8 -90 0 -85"/>`:
    '<path d="M-5 -78Q0 -73 5 -78" fill="none" stroke="#762744" stroke-width="1.8"/>';
  return `<defs>
    <linearGradient id="coat${index}" x2=".92" y2=".38">
      <stop stop-color="${dark}"/><stop offset=".4" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/>
    </linearGradient>
    </defs>
    <g transform="translate(${x} ${y}) scale(${size})">
      <ellipse rx="49" ry="6" cy="2" fill="#251853" opacity=".43"/>
      <g class="dancer">
        ${limb(-1)}${limb(1)}
        <g class="body">
          ${arm(-1)}${arm(1)}
          <g transform="scale(${santa?1.13:.85} 1)">
            <path fill="${suit}" d="M-32 -29Q-28 -77 0 -73Q28 -77 32 -29Q2 -18 -32 -29"/>
            <path d="M-32 -29Q0 -22 32 -29" stroke="url(#fur)" stroke-width="8" fill="none"/>
            <path d="M-29 -42Q0 -36 29 -42" stroke="#27182e" stroke-width="8" fill="none"/>
            <rect x="-6" y="-43" width="12" height="8" rx="1" fill="none" stroke="#ffcc6d" stroke-width="2.5"/>
            ${santa?'':'<path d="M-22 -68L-15 -53L-8 -59L0 -49L9 -59L16 -53L23 -68Z" fill="#ffdb86"/>'}
          </g>
          <g class="head">
            <ellipse cy="-90" rx="27" ry="25" fill="${hair}"/>
            ${santa?'':`<path d="M-21 -94L-37 -101Q-35 -83 -21 -84 M21 -94L37 -101Q35 -83 21 -84" fill="${skin}"/>`}
            <ellipse cy="-89" rx="23" ry="20" fill="${skin}"/>
            <ellipse cx="-10" cy="-89" rx="2.2" ry="2.9" fill="#301e31"/>
            <ellipse cx="10" cy="-89" rx="2.2" ry="2.9" fill="#301e31"/>
            <path d="M-15 -95Q-11 -99 -6 -96 M6 -96Q11 -99 15 -95" stroke="${hair}" stroke-width="3" fill="none" stroke-linecap="round"/>
            <g fill="#e05458" opacity=".6"><ellipse cx="-16" cy="-83" rx="5" ry="3"/><ellipse cx="16" cy="-83" rx="5" ry="3"/></g>
            ${beard}
            <ellipse cy="-85" rx="${santa?6:3}" ry="${santa?4:2}" fill="#e96e59"/>
            <g transform="translate(0 -103) scale(${index===0?-1:1} 1)">
              <path fill="${suit}" d="M-25 1Q-19 -44 19 -34Q36 -29 40 -9Q23 -21 24 2Z"/>
              <path d="M-25 1Q0 -5 25 1" stroke="${santa?'url(#fur)':'#ffd682'}" stroke-width="10" stroke-linecap="round" fill="none"/>
              <circle class="pom" cx="40" cy="-9" r="8" fill="${santa?'url(#fur)':'url(#brass)'}"/>
              <path d="M-10 -22L-8 -16L-3 -15L-8 -13L-10 -8L-12 -13L-17 -15L-12 -16Z" fill="#fff5ca"/>
            </g>
          </g>
        </g>
      </g>
    </g>`;
}

export function mountDance(host) {
  host.innerHTML=`<svg viewBox="0 0 900 600" aria-hidden="true">
    <defs>
      <linearGradient id="fur" x2=".4" y2="1"><stop stop-color="#fff8df"/><stop offset="1" stop-color="#cfcaef"/></linearGradient>
      <radialGradient id="brass" cx=".35" cy=".2" r=".8"><stop stop-color="#fff8cb"/><stop offset=".6" stop-color="#ffc85e"/><stop offset="1" stop-color="#ae5b28"/></radialGradient>
    </defs>
    ${dancer(0,340,520,.86)}${dancer(1,480,539,1.18)}${dancer(2,620,518,.85)}
  </svg>`;
  const cast=Array.from(host.querySelectorAll('.dancer'),el=>({
    el,body:el.querySelector('.body'),head:el.querySelector('.head'),
    legs:el.querySelectorAll('.leg'),arms:el.querySelectorAll('.arm')
  }));
  let strength=0,clock=0,last=0,resting=false;
  const rotate=(node,angle,x,y)=>node.setAttribute('transform','rotate('+angle+' '+x+' '+y+')');
  return (time,levels,beat,quiet)=>{
    const power=quiet?0:Math.min(1,Math.max(...[levels.left,levels.right].map(l=>l.low*1.6+l.mid*2+l.high*3)));
    strength=quiet?0:strength+(power-strength)*(power > strength ? .46 : .14);
    const dt=Math.min(64,time-last);
    last=time;
    if(strength<.02 && resting) return;
    resting=strength<.02;
    if(resting) strength=0;
    clock=beat??clock+dt*(.0011+.001*power);
    cast.forEach(({el,body,head,legs,arms},i)=>{
      const phase=Math.PI*(clock+(i===1?0:1)+.06*(i-1));
      const sway=Math.sin(phase)*strength;
      const lift=Math.max(0,-Math.cos(phase*2))*strength;
      el.setAttribute('transform','translate('+sway*4+' '+(-lift*(i===1?3:7))+')');
      rotate(body,sway*7,0,-28);
      rotate(head,-sway*12,0,-84);
      legs.forEach((leg,j)=>rotate(leg,-Math.max(0,sway*(j?1:-1))*34,12,-29));
      arms.forEach((arm,j)=>rotate(arm,5-strength*32+sway*(j?1:-1)*46,0,0));
    });
  };
}
