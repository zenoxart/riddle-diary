const STRIPS=18;
let turning=0;
export function stopFlip(){cancelAnimationFrame(turning);document.querySelector('.flip')?.remove()}
// Zwei Seiten nebeneinander: das rechte Blatt wandert nach links.
// Seiten untereinander: das untere Blatt wandert nach oben, über den waagerechten Falz.
export function flip(book){
  stopFlip();
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const leaves=[...document.querySelectorAll('.page:not([hidden]) .leaf')].filter(l=>l.offsetHeight);
  const leaf=leaves[leaves.length-1], up=innerWidth<760, single=leaves.length<2;
  const f=document.createElement('div');f.className='flip'+(up?' up':'');f.setAttribute('aria-hidden','true');
  Object.assign(f.style,{left:leaf.offsetLeft+'px',top:leaf.offsetTop+'px',width:leaf.offsetWidth+'px',height:leaf.offsetHeight+'px'});
  book.append(f);
  const W=leaf.offsetWidth, H=leaf.offsetHeight, step=(up?H:W)/STRIPS, strips=[], cast=document.createElement('div');cast.className='cast';f.append(cast);
  let parent=f;
  for(let n=0;n<STRIPS;n++){
    const s=document.createElement('div');s.className='strip';
    Object.assign(s.style,up?{height:step+'px',top:n?step+'px':'0'}:{width:step+'px',left:n?step+'px':'0'});
    for(let side=0;side<2;side++){
      const face=document.createElement('i'), at=-(side?STRIPS-1-n:n)*step+'px';
      face.style.setProperty('--W',W+'px');face.style.setProperty('--H',H+'px');
      face.style.setProperty('--x',up?'0px':at);face.style.setProperty('--y',up?at:'0px');s.append(face);
    }
    parent.append(s);parent=s;strips.push(s);
  }
  const axis=up?'rotateX':'rotateY', sign=up?-1:1, start=performance.now();
  f.draw=t=>{
    const eased=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, bend=Math.sin(Math.PI*t);
    // Der Falz läuft voraus, die äußere Kante hängt nach: so entsteht der Bogen.
    const lead=Math.max(-180,-180*eased-48*bend);let total=0;
    strips.forEach((s,n)=>{
      const next=Math.min(0,total+(n?bend*(2+9*n/STRIPS):lead)), own=next-total;total=next;
      s.style.transform=`${axis}(${own*sign}deg)`;
      const light=1-.42*Math.abs(Math.sin(total*Math.PI/180))+(total<-90?-.04:0);
      for(const face of s.querySelectorAll(':scope>i'))face.style.filter=`brightness(${light.toFixed(3)})`;
    });
    cast.style.opacity=.75*bend;
    // Ein einzelnes Blatt hat keine Gegenseite und löst sich am Ende auf.
    f.style.opacity=single&&t>.55?String(1-(t-.55)/.45):'1';
  };
  const run=now=>{const t=Math.max(0,Math.min(1,(now-start)/1500));f.draw(t);if(t<1)turning=requestAnimationFrame(run);else f.remove()};
  f.draw(0);turning=requestAnimationFrame(run);
}

// Wechselt das Buch zwischen nebeneinander und untereinander, bricht ein laufendes Blatt ab.
export function watchLayout() {
  let narrow = innerWidth < 760;
  const check = () => { if ((innerWidth < 760) !== narrow) { narrow = !narrow; stopFlip(); } };
  addEventListener('resize', check);
  return () => removeEventListener('resize', check);
}
