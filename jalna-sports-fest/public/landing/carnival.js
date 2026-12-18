/* Public Carnival views. Escape API text before inserting it into the page. */
function carnival(data, icons, fresh = false) {
  const {event} = data
  const sports = data.sports.filter(s => s.categories.length)
  const all = sports.flatMap(s => s.categories)
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[ch])
  const clean = name => name.replace(/Under\s*-\s*/i, 'Under-')
  // Keep published event keys and shared URLs intact when polishing display names.
  const label = name => clean(name).replace(/^Indian Girl$/, 'Indian Girls')
  const slug = name => encodeURIComponent(clean(name).toLowerCase().replace(/\s+/g,'-')).replaceAll("'",'%27')
  const cash = n => '₹' + n.toLocaleString('en-IN')
  const pad = n => String(n).padStart(2,'0')
  const date = (value, time=false) => new Date(value).toLocaleString('en-IN',{
    timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',
    ...(time ? {hour:'numeric',minute:'2-digit',hour12:true} : {})
  }) + (time ? ' IST' : '')
  const {start,end} = event.dates
  const range = start === end ? date(start) : (start.slice(0,7) === end.slice(0,7) ? Number(start.slice(-2)) : date(start)) + '–' + date(end)
  const venue = [event.venue.name,event.venue.city].filter(Boolean).join(', ')
  const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(venue)
  const {opensAt,closesAt} = event.registration
  const stage = event.stage
  const active = stage === 'registration_open'
  const archived = stage === 'archived'
  const playing = ['event_running','event_over'].includes(stage)
  const stageLabel = ({
    registration_not_started:'Opens ' + date(opensAt,true),
    registration_open:'Open until ' + date(closesAt,true),
    registration_closed:'Registration closed',
    event_running:'Happening now',event_over:'Event finished',archived:'Event archived'
  })[stage] || event.stageMessage || 'Check MyJalna'
  const open = c => active && c.registrationOpen && !c.full && !c.feePending
  const free = c => c.fee === 0 && !c.feePending
  const status = c => {
    if (!fresh) return 'Check availability in MyJalna'
    if (!active) return stageLabel
    if (c.full) return 'Category full'
    if (c.availabilityReason === 'draw_locked') return 'Draw locked · Entries closed'
    if (c.feePending) return 'Fee to be announced'
    if (!open(c)) {
      if (c.availabilityMessage) return c.availabilityMessage
      if (Date.parse(c.registrationOpensAt)>Date.now()) return 'Opens ' + date(c.registrationOpensAt,true)
      return 'Registration closed'
    }
    return (c.remaining<=5 ? 'Limited places' : 'Open for entry') +
      (Number.isInteger(c.remaining) ? ' · '+c.remaining+' of '+c.capacity+' places left' : '') +
      (c.registrationClosesAt ? ' · Closes '+date(c.registrationClosesAt,true) : '')
  }
  const artwork = ['Cricket','Football','Basketball','Lawn Tennis','Kho-Kho','Chess','Archery','Table Tennis']
  const image = s => artwork.includes(s.name) ? 'sport-'+artwork.indexOf(s.name) : 'athlete'
  const mode = cats => [...new Set(cats.map(c=>({team:'Team',pair:'Doubles',individual:'Individual'})[c.entryType]))].join(' & ').replace('Individual & Doubles','Singles & doubles')
  const url = (s,c) => '?sport='+slug(s.name)+(c?'&amp;category='+slug(c.name):'')
  const filters = {all:()=>true,open:c=>fresh&&open(c),free,team:c=>c.entryType==='team',solo:c=>c.entryType==='individual',pair:c=>c.entryType==='pair'}
  function cards(filter='all') {
    const match = Object.hasOwn(filters,filter) ? filters[filter] : filters.all
    let count=0, total=0
    const html=sports.map((s,n)=>{
      const cats=s.categories.filter(match)
      if (!cats.length) return ''
      count++
      total+=cats.length
      const available=cats.filter(open).length
      const prices=cats.filter(c=>!c.feePending && Number.isFinite(c.fee)).map(c=>c.fee)
      const lowest=Math.min(...prices)
      const highest=Math.max(...cats.flatMap(c=>c.prizes||[]))
      const noFee=cats.filter(free).length
      const fee=noFee ? (noFee===cats.length?'Free entry':noFee+(noFee===1?' free category':' free categories')) : prices.length ?
        (new Set(prices).size>1?'From ':'')+cash(lowest)+(cats.length===1?' / '+esc(cats[0].feeUnit):'') : 'Fee pending'
      const label=fresh && active ? (cats.length===1 ?
        (available ? (cats[0].remaining<=5?'Limited places':'Open') : esc(status(cats[0]))) :
        (available ? (available===cats.length?available+' open':available+' of '+cats.length+' open') : 'Entries closed')) :
        cats.length+(cats.length===1?' category':' categories')
      const href=url(s,cats.find(open)||cats[0])+(filter==='all'?'':'&amp;filter='+filter)
      return `<a class="game" href="${href}" data-code="${esc(slug(s.name))}">
      <span class="print"><img src="/sports-fest/landing/${image(s)}.webp" loading="lazy" width="540" height="540" alt=""><span>${pad(n+1)}</span></span>
      <span class="cardText"><b>${esc(s.name)}</b><small>${mode(cats)} · ${label}</small>
      <small class="cardFees"><span>${fee}</span>${highest>0?'<span>Top prize '+cash(highest)+'</span>':''}</small></span>
      <span class="launch">${icons.diagonal}</span></a>`
    }).join('')
    return {html:html||'<p>No categories match this filter.</p>',count,total}
  }

  // Competition details come from the published match rules. The app handles entry validation.
  function matchGuide(s,c) {
    const text=c.rulesText||''
    const squad=text.match(/(?:registration of|compulsory squad of) (\d+) players/i)?.[1]
    const report=text.match(/Report (\d+) minutes before/i)?.[1]
    const toss=text.match(/The toss (?:will take|takes) place (\d+) minutes before/i)?.[1]
    const arrival=report?'Report '+report+' minutes early'+
      (toss?' · Toss '+toss+' min before '+(s.name==='Football'?'kick-off':'play'):''):''
    let summary=c.description
    if(squad){
      const cricket=text.match(/match squad of (\d+) players before the toss: (\d+) playing players, including a wicketkeeper, and (\d+) substitutes/i)
      const overs=text.match(/one innings of (\d+) overs/i)?.[1]
      const football=text.match(/([A-Za-z0-9]+) players play at a time, including the goalkeeper, with (\w+) substitutes/i)
      const halves=text.match(/two (\d+)-minute halves, with a (\d+)-minute half-time break/i)
      if(cricket && overs){
        summary=cricket[2]+'-a-side · '+overs+' overs per team'
      } else if(football && halves){
        const players=football[1].toLowerCase()==='six'?'6':football[1]
        summary=players+'-a-side · Two '+halves[1]+'-minute halves'
      } else {
        summary=text.split('\n').filter(line=>/^[•-]/.test(line))[0]?.slice(1).trim()
      }
    }
    // Only shorten familiar published wording. A revised description passes through unchanged.
    if(s.name==='Basketball' && summary?.includes('four 5-minute quarters and 2-minute overtime'))
      summary='5-a-side · Four 5-minute quarters'
    if(s.name==='Lawn Tennis' && summary?.includes('best of 3 sets, with a 10-point'))
      summary='Best of 3 sets · 10-point tie-break at one set each'
    if(s.name==='Kho-Kho' && summary?.includes('chases twice and defends twice. Each turn lasts 5 minutes'))
      summary='Two 5-minute turns each to chase and defend'
    if(s.name==='Chess' && (!summary || summary.includes('10 minutes per player and no increment')))
      summary=s.formats?.[0]||summary
    if(s.name==='Archery' && !summary)
      summary=label(c.name).replace(/ (Boys|Girls)$/,'')+' bow'+(c.format==='knockout'?' · Individual knockout':'')
    if(s.name==='Table Tennis' && /11 points/.test(summary) && /best.of.(3|three)/i.test(summary) && /best.of.(5|five)/i.test(summary))
      summary='Games to 11 · Best of 3 until the final, then best of 5'

    // Key kit only. The full dress and equipment rules stay in the competition guide.
    const kit=text.split('\n').map(line=>line.replace(/^[•-]\s*/, '').trim())
      .find(line=>/^(Wear |Sports shoes )/i.test(line))
    const shortKit={
      'Wear sports shoes without metal studs or spikes. Remove jewellery and watches.':'Sports shoes without metal studs or spikes',
      'Wear shin guards and suitable footwear without metal studs or blades.':'Shin guards and shoes without metal studs or blades',
      'Wear sports shoes and remove jewellery and watches. Matching numbered jerseys are recommended.':'Sports shoes · Matching numbered jerseys recommended',
      'Wear tennis shoes and sportswear. Use a standard racket and approved tennis balls.':'Tennis shoes, sportswear, racket and approved balls',
      'Wear sports shoes. Remove jewellery and watches.':'Sports shoes · No jewellery or watches',
      'Wear sports shoes and use an approved racket. Keep mobile phones away from the playing area.':'Sports shoes and an approved racket',
      'Sports shoes and approved rackets are compulsory.':'Sports shoes and an approved racket'
    }
    const equipment=shortKit[kit]||kit||(text.includes('Use the organisers’ clock')?'Use the organisers’ clock':'')
    return {squad,arrival,summary,kit:equipment}
  }
  function unspecifiedAge(s,c) {
    return s.name==='Archery' && c.minAge==null && c.maxAge==null && / (Boys?|Girls?)$/i.test(c.name)
  }
  function entryInstructions(s,c) {
    const size=c.rosterMin===c.rosterMax?c.rosterMin:c.rosterMin+'–'+c.rosterMax
    const roster=c.entryType==='team'?size+' players in MyJalna. ':c.entryType==='pair'?'Enter both partners together. ':''
    const entryFee=c.feePending||c.fee==null?'Fee pending.':
      free(c)?'Entry is free.':'Pay '+cash(c.fee)+' per '+c.feeUnit+'.'
    return {
      category:'Sports Carnival → '+s.name+' → '+label(c.name),
      players:roster+'Upload photos and age proof. Under 18? Add signed guardian consent.',
      payment:entryFee+' Check approval in MyJalna.'
    }
  }
  function eligibility(c) {
    const d=c.ageReferenceDate||event.ageReferenceDate
    const parts=[]
    if (c.maxAge) parts.push('Under '+c.maxAge+' on '+date(d))
    if (c.minAge) parts.push('Age '+c.minAge+' or older on '+date(d))
    if (c.genderRule==='mixed') parts.push('One male and one female player')
    if (c.captainMin) parts.push(c.captainMin+' captain'+(c.captainMin>1?'s':'')+' required')
    if (c.substituteMax!=null) parts.push('Up to '+c.substituteMax+' substitutes')
    return parts.join(' · ')
  }
  function eligible(c,dob,gender) {
    const ref=c.ageReferenceDate||event.ageReferenceDate
    const age=Number(ref.slice(0,4))-Number(dob.slice(0,4))-(dob.slice(5)>ref.slice(5)?1:0)
    return age>=0 && age<=100 && age>=(c.minAge??0) && age<(c.maxAge??101) &&
      ['any','mixed',gender].includes(c.genderRule||'any')
  }
  function category(s,c,strip='') {
    const {squad,arrival,summary,kit}=matchGuide(s,c)
    const fee=c.feePending||c.fee==null?'To be announced':free(c)?'Free':cash(c.fee)+' / '+c.feeUnit
    const fields=[['Entry fee',fee]]
    if (c.entryType==='team') {
      const size=squad||(c.rosterMin===c.rosterMax?c.rosterMin:c.rosterMin+'–'+c.rosterMax)
      fields.push(['Squad size',size+' players'])
    } else fields.push(['Entry',c.entryType==='pair'?'2 players':'Individual'])
    ;(c.prizes||[]).forEach((p,k)=>fields.push([(['First','Second','Third'][k]||'Place '+(k+1))+' prize',cash(p)]))
    const limits=unspecifiedAge(s,c)?'Age range unspecified':squad && c.rulesText.includes('Aadhaar')?'Aadhaar required for each player':eligibility(c)
    const facts=[['Format',summary],['Eligibility',limits],['Arrival',arrival],['Equipment',kit]]
    return `<div class="category">
      <div class="entryHead">${strip}<p class="state" data-available="${!!(fresh&&open(c))}">${esc(status(c))}</p></div>
      <dl style="--stats:${fields.length}">${fields.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <div class="matchDay">${facts.filter(([,value])=>value).map(([key,value])=>
        `<p><b>${key}</b><span>${esc(value)}</span></p>`).join('')}</div></div>`
  }
  function rules(s,c) {
    if (!c.rulesText?.trim()) {
      const items=s.formats?.length?s.formats:[c.description||eligibility(c)].filter(Boolean)
      return `<details open><summary>${esc(s.name)} format${icons.plus}</summary><ul>${items.map(line=>'<li>'+esc(line)+'</li>').join('')}</ul></details>`
    }
    const sections=[]
    for (const line of c.rulesText.split('\n').map(x=>x.trim()).filter(Boolean)) {
      // The published fragment omits the condition for a replacement. Don't invent it.
      if(s.name==='Cricket' && line.includes('If any of your player from the given 8 players up-to the first 3 overs, then your 9th player will automatically become your 8th player.')) continue
      if (/^[A-Z][A-Z &’'(),/0-9-]+$/.test(line)) sections.push({title:line,items:[]})
      else {
        if(!sections.length) sections.push({title:'Match rules',items:[]})
        sections.at(-1).items.push(line.replace(/^[•-]\s*/, '').replace(/\.\*$/, '.'))
      }
    }
    return sections.map(({title,items})=>`<details><summary>${esc(title[0]+title.slice(1).toLowerCase())}${icons.plus}</summary><ul>${items.map(item=>'<li>'+esc(item)+'</li>').join('')}</ul></details>`).join('')
  }
  function detail(s,c,filter) {
    const n=sports.indexOf(s)
    const colour=['#ff6034','#3457ff','#ff531c','#c1df21','#f1a713','#82a2df','#31b09a','#ff6353'][artwork.indexOf(s.name)]||'#ff6034'
    const prev=sports[(n+sports.length-1)%sports.length], next=sports[(n+1)%sports.length]
    const back=filter==='all'?'?view=carnival':'?filter='+filter
    const action=playing?'Fixtures &amp; results':fresh&&open(c)?'Register in MyJalna':'Registration guide'
    const strip=`<div class="catStrip" role="group" aria-label="Entry categories">${s.categories.map(item=>`<button data-category="${esc(slug(item.name))}" aria-pressed="${item===c}">${esc(label(item.name))}</button>`).join('')}</div>`
    return `<article class="sportDetail" style="--sp:${colour}">
    <div class="frame crumbs"><a href="${back}#sports">${icons.left} All sports</a><span>Sports Carnival ${icons.chev} ${esc(s.name)}</span><span>${pad(n+1)} / ${pad(sports.length)}</span></div>
    <section class="frame statHero">
    <div class="product">
      <div class="season"><b></b>${mode(s.categories)}<span></span>${c.format==='knockout'?'Knockout':'Competition'}</div>
      <h1>${esc(s.name)}</h1>
      <div class="liveDetails" aria-live="polite">${category(s,c,strip)}</div>
      <div class="sheetActions"><a href="${playing?'#fixtures':'#registration'}" class="btn">${action} ${icons.down}</a><a href="#format">Match rules ${icons.down}</a></div>
    </div>
 <aside class="exhibit"><div><img src="/sports-fest/landing/${image(s)}.webp" alt=""><svg viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true">${Array.from({length:8},(_,j)=>`<path d="M ${38+j*20} 449Q${203+j*17} ${220+j*5} 480 ${146+j*12}" fill="none" stroke="currentColor" stroke-width="9"/>`).join('')}</svg><span>${pad(n+1)}</span></div><div><span>${range}</span><a href="${maps}" target="_blank" rel="noopener">${esc(venue)} ${icons.diagonal}</a></div></aside>
    </section>
    <div class="frame smallPrint" data-stamp></div>
    <section id="format" class="frame formatBlock"><div><h2>Match rules<span class="point">.</span></h2>
    <p>${esc(s.name)} · ${esc(label(c.name))}</p><a href="#fixtures" class="inline">Fixtures &amp; results ${icons.down}</a></div>
    <div class="faqs regulations">${rules(s,c)}</div></section>
    <nav class="otherGames frame" aria-label="Browse other sports"><a href="${url(prev)}">${icons.left} ${esc(prev.name)}</a><a href="${url(next)}">${esc(next.name)} ${icons.right}</a></nav>
    </article>`
  }
  function drawHTML(draw) {
    const names=new Map(draw.entries.map(e=>[e.id,e.name]))
    const name=id=>esc(names.get(id)||'To be decided')
    const rounds=draw.rounds.map((round,k)=>{
      const label=['Final','Semi-finals','Quarter-finals'][draw.rounds.length-k-1]||'Round '+(k+1)
      return `<section><h4>${label}</h4>${round.map(m=>{
        const note=m.scoreData?.note
        const result=[m.score,note&&!m.score?.includes(note)?note:null].filter(Boolean).join(' · ')
        return `<div class="match"><b>${name(m.a)} ${m.bye?'· Bye':'vs '+name(m.b)}</b>
        ${m.bye?'':`<span>${m.time?date(m.time,true):'Time pending'} ${m.court?'· '+esc(m.court):''}${Number.isFinite(m.duration)&&m.duration>0?' · '+m.duration+' min':''}</span>
        <span>${esc(result)}${m.winner?(result?' · ':'')+'Winner — '+name(m.winner):''}</span>`}</div>`
      }).join('')}</section>`
    }).join('')
    return `<details class="draw"><summary>${esc(draw.sport)} · ${esc(label(draw.category))} ${icons.plus}</summary>
    ${draw.champion?'<h3>Champion — '+esc(draw.champion)+'</h3>':''}${rounds}</details>`
  }
  function calendar() {
    const after=new Date(Date.parse(end)+86400000).toISOString().slice(0,10)
    const day=d=>d.replaceAll('-','')
    const text=s=>s.replace(/([\\,;])/g,'\\$1').replace(/[\r\n]+/g,' ')
    return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Jalna First//Carnival 2027//EN','BEGIN:VEVENT',
      'UID:jalna-sports-carnival-2027@jalnafirst.in','DTSTAMP:'+data.generatedAt.slice(0,19).replace(/[-:]/g,'')+'Z',
      'DTSTART;VALUE=DATE:'+day(start),'DTEND;VALUE=DATE:'+day(after),'SUMMARY:'+text(event.publicName),
      'LOCATION:'+text(venue+', '+event.venue.state),'URL:https://jalnafirst.in/sports-fest/','END:VEVENT','END:VCALENDAR',''].join('\r\n')
  }
  return {event,sports,all,date,range,venue,maps,stageLabel,active,archived,playing,open,free,filters,eligible,
    cards,detail,image,calendar,drawHTML,slug,esc,url,clean,label,status,category,rules,unspecifiedAge,entryInstructions}
}
if(typeof module!=='undefined') module.exports=carnival
