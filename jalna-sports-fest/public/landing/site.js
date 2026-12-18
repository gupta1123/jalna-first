const $=(s,el=document)=>el.querySelector(s)
const $$=(s,el=document)=>[...el.querySelectorAll(s)]
const toggle=$('.mobile-toggle'),menu=$('#menu'),events=$('.event-menu')

const shade=$('.menuShade')
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
function nav(open){
  if(open===menu.classList.contains('open'))return
  menu.classList.toggle('open',open)
  toggle.setAttribute('aria-expanded',String(open))
  shade.hidden=!open
  for(const el of $$('main, footer, .skip'))el.inert=open
  document.documentElement.classList.toggle('inMenu',open)
  if(!open&&events)events.open=false
  if(open)$('a',menu).focus({preventScroll:true})
}
toggle.onclick=()=>nav(!menu.classList.contains('open'))
shade.onclick=()=>{nav(false);toggle.focus({preventScroll:true})}
document.addEventListener('click',e=>{
  if(!e.target.closest('header')||e.target.closest('header a'))nav(false)
  if(events&&!events.contains(e.target))events.open=false
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(events?.open){events.open=false;$('summary',events).focus()}
    else if(menu.classList.contains('open')){nav(false);toggle.focus()}
  }
  if(e.key==='Tab' && menu.classList.contains('open')){
    const first=$('header .brand')
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();toggle.focus()}
    if(!e.shiftKey&&document.activeElement===toggle){e.preventDefault();first.focus()}
  }
})
matchMedia('(max-width:940px)').addEventListener('change',()=>nav(false))
window.addEventListener('pageshow',()=>nav(false))

const meet=$('.meet')
if(meet){
  const links=$$('.readout a',meet)
  const play=$('.timed',meet)
  const frames=$$('.player',meet)
  const spot=$('.raceSpot',meet)
  const readout=$('.readout',meet)
  const canHover=matchMedia('(hover: hover)')
  const introMs=480,slideMs=3000
  const dial=$('.slideTimer circle',meet)
  let progress,timer,tapped=null,start=null,pos=0
  let visible=!('IntersectionObserver' in window),paused=reduced.matches
  let introLeft=paused?0:links.length,ready=false
  function stopTimer(){
    clearTimeout(timer)
    progress?.cancel()
  }
  function schedule(){
    stopTimer()
    meet.classList.toggle('opening',introLeft>0)
    if(!ready || !visible || document.hidden || paused || start || menu.classList.contains('open') ||
       readout.matches(':focus-within') || (canHover.matches && readout.matches(':hover')))return
    const duration=introLeft?introMs:slideMs
    if(!reduced.matches && !introLeft){
      progress=dial?.animate?.([{strokeDashoffset:100},{strokeDashoffset:0}],{duration,easing:'linear',fill:'forwards'})
    }
    timer=setTimeout(()=>{
      if(introLeft)introLeft--
      change(1)
    },duration)
  }
  function change(delta){
    pos=(pos+delta+links.length)%links.length
    meet.dataset.current=String(pos)
    spot.href=links[pos].href
    spot.setAttribute('aria-label',links[pos].textContent.replace(/^\d+ \/ \d+/, '').trim())
    links.forEach((b,n)=>b.hidden=n!==pos)
    schedule()
  }
  function step(delta){
    introLeft=0
    change(delta)
  }
  function pause(stop){
    if(stop)introLeft=0
    paused=stop
    meet.classList.toggle('paused',paused)
    play.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow')
    schedule()
  }
  play.onclick=()=>pause(!paused)
  $$('.switcher button:not(.timed)',meet).forEach((b,n)=>b.onclick=()=>step(n?1:-1))
  for(const name of ['pointerenter','pointerleave','focusin','focusout']){
    readout.addEventListener(name,()=>requestAnimationFrame(schedule))
  }
  reduced.addEventListener('change',()=>pause(reduced.matches))
  document.addEventListener('visibilitychange',schedule)
  new MutationObserver(schedule).observe(menu,{attributeFilter:['class']})
  window.addEventListener('pageshow',schedule)
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    schedule()
  }).observe(meet)
  spot.addEventListener('pointerdown',()=>{tapped=pos;stopTimer()})
  spot.addEventListener('pointerup',schedule)
  spot.addEventListener('pointercancel',schedule)
  spot.addEventListener('click',e=>{
    if(tapped!==null && tapped!==pos)e.preventDefault()
    tapped=null
  })
  meet.addEventListener('touchstart',e=>{start=e.touches[0];stopTimer()},{passive:true})
  meet.addEventListener('touchend',e=>{
    if(!start)return
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
    start=null
    if(Math.abs(dx)>45&&Math.abs(dy)<Math.abs(dx))step(dx<0?1:-1)
    else schedule()
  },{passive:true})
  meet.addEventListener('touchcancel',()=>{start=null;schedule()},{passive:true})
  pause(paused)
  // Keep the first sport visible until every quick cut can be painted.
  Promise.all(frames.map(img=>img.decode?.())).catch(()=>{introLeft=0}).then(()=>{
    ready=true
    schedule()
  })
}
