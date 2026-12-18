;(() => {
  const api='https://jalnafirst-d1c348495722.herokuapp.com/api/carnival/v1/public/'
  const $=selector=>document.querySelector(selector)
  const $$=selector=>Array.from(document.querySelectorAll(selector))
  const initial=JSON.parse($('#initial').textContent)
  const festival=!!$('#festivalRoot')
  const params=new URLSearchParams(location.search)
  const overviewSteps=$$('#entrySteps span[id]').map(field=>[field,field.textContent])
  const setText=(el,text)=>{ if(el && el.textContent!==text) el.textContent=text }
  const setFirst=(el,text)=>{ if(el) el.firstChild.textContent=text+' ' }
  const setLast=(el,text)=>{ if(el) el.lastChild.textContent=' '+text }
  const update=(el,html)=>{
    if(el._rendered===html) return
    el.innerHTML=html
    el._rendered=html
  }
  let v, fresh=false, saved=initial, selected, sport, draws=null, drawsFresh=false, busy=false
  let filter=params.get('filter')||'all'
  function saveURL(){
    try {history.replaceState(null,'',location.pathname+'?'+params.toString()+(sport?'':'#sports'))} catch {}
  }
  function stamp(){
    const label=(fresh?'Updated ':'Saved listing · ')+v.date(saved.generatedAt,true)+
      (fresh?'':' · Check MyJalna for openings.')
    $$('[data-stamp]').forEach(el=>setText(el,label))
  }
  function home(){
    const block=$('.eventName')
    block.hidden=v.archived
    $$('a[href*="sports-fest/"]').forEach(a=>a.hidden=v.archived)
    setText($('.event-menu a small'),v.range)
    setText($('.menuEvent span'),v.range)
    setLast($('.when span'),v.range)
    setLast($('.when a'),v.venue)
    $('.when a').href=v.maps
    setLast($('.eventName .micro'),fresh?v.stageLabel:'Sports calendar')
    const link=$('.eventName .btn')
    link.href=v.playing?'/sports-fest/#fixtures':'/sports-fest/'
    setFirst(link,v.playing?'Fixtures & results':'Explore carnival')
  }
  function renderCards(){
    if(!Object.hasOwn(v.filters,filter)||filter==='open'&&(!fresh||!v.active)) filter='all'
    $$('[data-filter]').forEach(b=>{
      b.setAttribute('aria-pressed',String(b.dataset.filter===filter))
      b.hidden=b.dataset.filter==='open' && (!fresh||!v.active)
    })
    const {count,total,html}=v.cards(filter)
    update($('.games'),html)
    const openCount=v.all.filter(v.open).length
    const showOpen=filter==='all'&&fresh&&v.active
    const counts=count+(count===1?' sport':' sports')+' · '+total+(showOpen&&openCount===total?' open':'')+(total===1?' category':' categories')
    setText($('#matchCount'),counts+(showOpen&&openCount!==total?' · '+openCount+' open':'')+
      (filter==='all'?' · '+v.all.filter(v.free).length+' free':''))
  }
  function choices(){
    const dob=$('#ageForm input[type=date]').value, gender=$('#ageForm').elements.gender.value
    if(!dob||!gender) return
    function group(unknown){
      let count=0
      const rows=v.sports.map(s=>{
        const cats=s.categories.filter(c=>v.eligible(c,dob,gender)&&v.unspecifiedAge(s,c)===unknown)
        if(!cats.length) return ''
        count+=cats.length
        const title=`<img src="/sports-fest/landing/${v.image(s)}.webp" alt="" width="44" height="44"><b>${v.esc(s.name)}</b>`
        const label=c=>v.esc(v.label(c.name))+(fresh&&!v.open(c)?' (closed)':'')
        if(cats.length===1) return `<a class="matchRow" href="${v.url(s,cats[0])}">${title}<span>${label(cats[0])}</span><i aria-hidden="true">↗</i></a>`
        return `<details><summary class="matchRow">${title}<span>${cats.length} categories</span><i aria-hidden="true">+</i></summary>
          ${cats.map(c=>`<a class="matchOption" href="${v.url(s,c)}">${label(c)}<i aria-hidden="true">↗</i></a>`).join('')}</details>`
      }).join('')
      if(!count) return unknown?'':'<p>No matches for this age and gender.</p>'
      const heading=unknown?'Age range unspecified':count+(count===1?' matching category':' matching categories')
      return `<p>${heading}</p><div class="matchList">${rows}</div>`
    }
    update($('#choices'),group(false)+group(true))
  }
  function renderDetail(){
    const box=$('#sportView')
    const focus=box.contains(document.activeElement)?document.activeElement.dataset.category:null
    const expanded=$$('.regulations details[open]').map(el=>el.querySelector('summary').textContent)
    const same=box.dataset.event===selected.event
    const html=v.detail(sport,selected,filter)
    if(box._rendered!==html){
      update(box,html)
      box.dataset.event=selected.event
      if(same) $$('.regulations details').forEach(el=>el.open=expanded.includes(el.querySelector('summary').textContent))
      if(focus) $$('[data-category]').find(b=>b.dataset.category===focus)?.focus({preventScroll:true})
    }
    document.title=sport.name+' · Jalna Sports Carnival'
    stamp()
  }
  function fixtures(){
    const box=$('#draws')
    const visible=(draws||[]).filter(d=>!selected||d.event===selected.event)
    let message=draws===null?'Loading fixtures…':
      !visible.length?(selected?'No fixtures published for this category yet.':'No fixtures published yet.'):
      'All times are in IST.'
    if(!drawsFresh) message=draws===null?'Check the schedule for match times.':'Showing saved fixtures. Check the schedule for updates.'
    setText($('.fixtureRow p'),message)
    const html=visible.map(v.drawHTML).join('')
    if(box._rendered!==html){
      const expanded=$$('.draw[open]').map(el=>el.querySelector('summary').textContent)
      update(box,html)
      $$('.draw').forEach(el=>el.open=visible.length===1||expanded.includes(el.querySelector('summary').textContent))
    }
  }
  function festivalPage(){
    const root=$('#festivalRoot'), box=$('#sportView')
    const {event,playing,active,archived}=v
    const requested=params.get('sport')
    sport=v.sports.find(s=>decodeURIComponent(v.slug(s.name))===requested)
    selected=sport?.categories.find(c=>decodeURIComponent(v.slug(c.name))===params.get('category'))
    const missing=requested&&(!sport||params.has('category')&&!selected)
    if(missing) sport=null
    if(!selected) selected=sport?.categories.find(v.open)||sport?.categories[0]
    $('#missing').hidden=!missing||archived
    setText($('#missing'),fresh?'This selection is no longer listed. Browse the available categories.':'This selection is missing from the saved listing. Check MyJalna.')
    root.hidden=!!sport||archived
    box.hidden=!sport||archived
    $('#fixtures').hidden=archived
    $('#rules').hidden=archived||playing
    $('#archived').hidden=!archived
    $('header nav').hidden=archived
    $('.head .btn').hidden=archived
    $('footer .indexLinks').hidden=archived
    $('.mobile-toggle').hidden=archived
    if(archived) { update(box,'');update($('#draws'),'');return }
    const header=$('.head .btn')
    const featured=new Set(v.sports.map(s=>v.slug(s.name)))
    $$('.readout a').forEach(a=>{
      const target=a.dataset.target ||= a.getAttribute('href')
      a.href=featured.has(target.slice(7))?target:'#sports'
    })
    const current=$('.readout a:not([hidden])')
    if(current) $('.raceSpot').href=current.href
    $('footer a[href*="maps/search"]').href=v.maps
    const guideLink=$('footer a[href="#registration"]')
    const canEnter=fresh && active && (selected?v.open(selected):v.all.some(v.open))
    const hero=$('.meetTitle')
    const month=new Date(event.dates.start).toLocaleString('en-IN',{month:'long',year:'numeric',timeZone:'Asia/Kolkata'})
    setLast(hero.querySelector('.season'),month)
    const stub=$('.eventStub')
    const fixturesBlock=$('#fixtures')
    const sportsGrid=$('#sports')
    if(!sport && playing && stub.nextElementSibling!==fixturesBlock) stub.after(fixturesBlock)
    if(!playing && fixturesBlock.parentElement===root) box.after(fixturesBlock)
    sportsGrid.hidden=archived
    header.href=playing?'#fixtures':'#registration'
    setFirst(header,playing?'Fixtures & results':canEnter?'Register in app':'MyJalna app')
    const sportLink=$('header nav a:nth-child(2)')
    sportLink.href=sport?'?view=carnival#sports':'#sports'
    const rulesLink=$('header nav a:last-of-type')
    rulesLink.href=sport?'#format':'/sports-fest/rules/'
    guideLink.hidden=playing
    const deadline=fresh?v.stageLabel:'Check MyJalna for availability'
    const stageMessage=fresh && event.stageMessage && event.stageMessage!==deadline ? event.stageMessage : ''
    setText($('#stageMessage'),stageMessage)
    $('#stageMessage').hidden=!stageMessage
    setText($('.window'),deadline)
    setText($('.eventStub b'),v.range)
    setFirst($('.eventStub a b'),v.venue)
    $('.eventStub a').href=v.maps
    $('.cal').href='data:text/calendar;charset=utf-8,'+encodeURIComponent(v.calendar())
    $('.cal').download='carnival.ics'
    setLast($('.barCode'),'JSC · '+v.range)
    setText($('.meetTitle sup'),'’'+event.dates.start.slice(2,4))
    const main=$('.meetTitle .btn'),secondary=$('.meetTitle .lineLink')
    main.href=playing?'#fixtures':'#sports'
    setFirst(main,playing?'Fixtures & results':'Explore '+v.sports.length+' sports')
    secondary.href=playing?'#sports':'#registration'
    setFirst(secondary,playing?'All sports':'How to enter')
    setText($('[data-ground]'),event.venue.name)
    const closed=event.stage==='registration_closed'
    $('#entrySteps').hidden=closed
    const instructions=selected?v.entryInstructions(sport,selected):null
    const unavailable=selected && fresh && active && !v.open(selected)
    setText($('.entryWindow'),closed?'Entries closed. Track your status in MyJalna.':
      unavailable?v.status(selected):fresh?deadline:'Register in MyJalna.')
    if(instructions){
      setText($('#entryChoice'),instructions.category)
      setText($('#entryPlayers'),instructions.players)
      setText($('#entryPayment'),instructions.payment)
    }else{
      for(const [field,copy] of overviewSteps) setText(field,copy)
    }
    setText($('[data-faq="dates"] p'),'From '+v.date(event.registration.opensAt,true)+' to '+v.date(event.registration.closesAt,true)+'.')
    setText($('[data-faq="age"] li'),'You must be younger than the age limit on '+v.date(event.ageReferenceDate)+'.')
    setText($('#ageNote'),'Age on '+v.date(event.ageReferenceDate)+' · Details stay on this device.')
    $('#ageForm input[type=date]').max=event.ageReferenceDate
    if(fresh && params.get('filter')==='open') filter='open'
    renderCards()
    if(sport) renderDetail()
    if($('#choices').childElementCount) choices()
    stamp()
    fixtures()
  }
  function render(){
    v=carnival(saved,initial.icons,fresh)
    if(festival) festivalPage()
    else home()
  }
  if(festival){
    $('#festivalRoot').insertAdjacentHTML('beforebegin','<p class="frame notice" id="stageMessage" hidden></p><p class="frame notice" id="missing" hidden></p><p class="frame" id="archived" hidden>This Carnival has ended. <a href="/">Return to the forum</a></p>')
    $('.filters').onclick=e=>{
      const button=e.target.closest('[data-filter]')
      if(!button) return
      filter=button.dataset.filter
      if(filter==='all') params.delete('filter')
      else params.set('filter',filter)
      renderCards()
      saveURL()
    }
    $('#checkToggle').onclick=e=>{
      const panel=$('#checker')
      panel.hidden=!panel.hidden
      e.currentTarget.setAttribute('aria-expanded',String(!panel.hidden))
      if(!panel.hidden) panel.scrollIntoView({block:'nearest'})
    }
    $('#ageForm').onsubmit=e=>{e.preventDefault();choices();$('#choices').scrollIntoView({block:'nearest'})}
    $('#ageForm').oninput=()=>update($('#choices'),'')
    $('#sportView').onclick=e=>{
      const button=e.target.closest('[data-category]')
      if(!button) return
      selected=sport.categories.find(c=>v.slug(c.name)===button.dataset.category)
      params.set('category',decodeURIComponent(button.dataset.category))
      saveURL()
      festivalPage()
    }
  }
  async function read(path){
    const res=await fetch(api+path,{credentials:'omit',signal:AbortSignal.timeout(10000)})
    if(!res.ok) throw Error('Carnival request failed')
    return res.json()
  }
  async function loadData(){
    const previous=saved
    try{
      const data=await read(festival?'site':'event')
      if(!data.event?.registration||!data.event.dates||!data.generatedAt||
        (festival&&!data.sports?.every(s=>Array.isArray(s.categories)))) throw Error('Incomplete listing')
      saved=festival?data:{...data,sports:[]}
      fresh=true
      render()
    }catch{
      saved=previous
      fresh=false
      render()
    }
    if(festival&&!v.archived){
      try{
        const response=await read('draws')
        if(!Array.isArray(response.draws)||!response.draws.every(d=>Array.isArray(d.entries)&&Array.isArray(d.rounds)&&d.rounds.every(Array.isArray))) throw Error('Incomplete draw')
        draws=response.draws
        drawsFresh=true
      }catch{drawsFresh=false}
      fixtures()
    }
  }
  async function refresh(){
    if(busy||document.hidden) return
    busy=true
    try { await loadData() } finally { busy=false }
  }
  render()
  refresh()
  setInterval(refresh,60000)
  document.addEventListener('visibilitychange',refresh)
  window.addEventListener('online',refresh)
  window.addEventListener('pageshow',e=>{if(e.persisted) refresh()})
})()
