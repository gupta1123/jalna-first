// Display translations only. Form values, category IDs, URLs and API data stay unchanged.
(() => {
  const key = 'jsc_language'
  const supported = ['en','mr','hi']
  let language = 'en'
  function saved(){
    try { return localStorage.getItem(key) } catch { return language }
  }
  const translations = window.jalnaMessages
  function line(source, lang){
    const text = source.trim().replace(/\s+/g,' ')
    if(text==='Because Jalna comes first!' && lang!=='en') return lang==='mr'?'कारण जालना पहिलं!':'क्योंकि जालना पहले है!'
    if(!text || lang==='en' || !/[A-Za-z]/.test(text)) return source
    const mr = lang==='mr'
    const word = (a,b)=>mr?a:b
    const lookup = x=>Object.hasOwn(translations,x)?translations[x][mr?0:1]:undefined
    const t = x=>line(x,lang)
    function render(){
      if(text.startsWith('Age on ') && !lookup(text)) return t(text.slice(7).split(' · ')[0])+word(' रोजीचे वय · माहिती या उपकरणावरच राहते.',' के अनुसार उम्र · जानकारी इसी डिवाइस पर रहती है।')
      if(text.startsWith('Updated ')) return t('Updated')+' '+t(text.slice(8))
      let m=text.match(/^(\d+) of (\d+) places left$/)
      if(m) return word(m[2]+' पैकी '+m[1]+' जागा शिल्लक',m[2]+' में से '+m[1]+' स्थान बाकी')
      m=text.match(/^(\d+) of (\d+) open$/)
      if(m) return word(m[2]+' पैकी '+m[1]+' खुले',m[2]+' में से '+m[1]+' खुले')
      m=text.match(/^(\d+) (matching categories|matching category|open categories|open category|categories|category|sports?|players?|open|free|free categories|free category)$/)
      if(m){
        const units={'matching categories':['योग्य गट','योग्य श्रेणियाँ'],'matching category':['योग्य गट','योग्य श्रेणी'],'open categories':['गटांत नोंदणी सुरू','श्रेणियों में पंजीकरण चालू'],'open category':['गटात नोंदणी सुरू','श्रेणी में पंजीकरण चालू'],categories:['गट','श्रेणियाँ'],category:['गट','श्रेणी'],sports:['खेळ','खेल'],sport:['खेळ','खेल'],player:['खेळाडू','खिलाड़ी'],players:['खेळाडू','खिलाड़ी'],open:['गट खुले','श्रेणियाँ खुली'],free:['मोफत','निःशुल्क'],'free categories':['मोफत गट','निःशुल्क श्रेणियाँ'],'free category':['मोफत गट','निःशुल्क श्रेणी']}
        return m[1]+' '+units[m[2]][mr?0:1]
      }
      m=text.match(/^Under[- ](\d+) (Boys|Girls)$/)
      if(m) return m[1]+word(' वर्षांखालील ',' वर्ष से कम ')+(m[2]==='Boys'?word('मुले','लड़के'):word('मुली','लड़कियाँ'))
      if(text.endsWith(' (closed)')) return t(text.slice(0,-9))+' ('+word('बंद','बंद')+')'
      if(text.startsWith('Top prize ')) return t('Top prize')+' '+text.slice(10)
      if(text.includes(' → ')) return text.split(' → ').map(t).join(' → ')
      if(text.includes(' · ') && /^(Cricket|Football|Basketball|Lawn Tennis|Chess|Kho-Kho|Table Tennis|Archery|JSC) · /.test(text)) return text.split(' · ').map(t).join(' · ')
      if(lookup(text) && !/places left|^Team ·|^Individual ·|^Singles & doubles ·|^Doubles ·|^\d+ sports? ·/.test(text)) return lookup(text)
      if(text.includes(' · ')) return text.split(' · ').map(t).join(' · ')
      if(text.includes(' vs ')) return text.split(' vs ').map(t).join(word(' विरुद्ध ',' बनाम '))
      if(text.startsWith('Champion — ')) return 'विजेता'+' — '+text.slice(11)
      if(text.startsWith('Winner — ')) return 'विजेता — '+text.slice(9)
      if(/^Round [0-9]+$/.test(text)) return word('फेरी ','दौर ')+text.slice(6)
      if(/^\d+ min$/.test(text)) return text.split(' ')[0]+word(' मिनिटे',' मिनट')
      if(/^₹[\d,]+ \/ (team|athlete|pair)$/.test(text)){
        const [amount,unit]=text.split(' / ')
        return amount+' / '+({team:word('संघ','टीम'),athlete:word('खेळाडू','खिलाड़ी'),pair:word('जोडी','जोड़ी')})[unit]
      }
      m=text.match(/^(Opens|Closes|Open until) (.+)$/)
      if(m) return (m[1]==='Opens'?word('नोंदणी सुरू','पंजीकरण शुरू'):word('अंतिम मुदत','अंतिम तिथि'))+' · '+t(m[2])
      m=text.match(/^Explore (\d+) sports$/)
      if(m) return m[1]+word(' खेळ पाहा',' खेल देखें')
      const months=['जानेवारी','फेब्रुवारी','मार्च','एप्रिल','मे','जून','जुलै','ऑगस्ट','सप्टेंबर','ऑक्टोबर','नोव्हेंबर','डिसेंबर']
      const hindi=['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर']
      return text.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b/g,(_,m)=>(mr?months:hindi)['JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m)/3])
        .replace(/\b(am|pm)\b/gi,x=>x.toLowerCase()==='am'?word('म.पू.','पूर्वाह्न'):word('म.उ.','अपराह्न')).replace(/\bIST\b/g,word('भारतीय वेळ','भारतीय समय'))
    }
    return source.replace(source.trim(),()=>render())
  }
  window.jalnaTranslate=(source,lang)=>source.split('\n').map(x=>line(x,lang)).join('\n')
  if(document.currentScript.dataset.react!==undefined) return

  const originals=new WeakMap()
  const attrs=['alt','aria-label','placeholder','title']
  function apply(node,attr){
    const value=attr?node.getAttribute(attr):node.data
    if(!value) return
    const record=originals.get(node)||{}
    const last=record[attr]
    const source=last?.display===value?last.source:value
    const display=window.jalnaTranslate(source,language)
    record[attr]={source,display}
    originals.set(node,record)
    if(display!==value){
      if(attr) node.setAttribute(attr,display)
      else node.data=display
    }
  }
  function visit(node){
    if(node.nodeType===3) apply(node)
    else if(node.nodeType===1){
      if(node.matches('script,style,noscript,[translate=no]')) return
      for(const attr of attrs) if(node.hasAttribute(attr)) apply(node,attr)
      node.childNodes.forEach(visit)
    }
  }
  const observer=new MutationObserver(changes=>{
    for(const change of changes){
      if(change.target.parentElement?.closest('script,style,[translate=no]')) continue
      if(change.type==='childList') change.addedNodes.forEach(visit)
      else if(change.type==='attributes') apply(change.target,change.attributeName)
      else visit(change.target)
    }
  })
  function select(code){
    language=supported.includes(code)?code:'en'
    document.documentElement.lang=language
    document.querySelectorAll('.jf-language').forEach(el=>{
      el.value=language
      el.setAttribute('aria-label',line('Language',language))
    })
    observer.disconnect()
    visit(document.documentElement)
    if(language!=='en')observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributeFilter:attrs})
  }
  function ready(){
    document.querySelectorAll('.jf-language').forEach(el=>el.onchange=()=>{
      try {localStorage.setItem(key,el.value)} catch {}
      select(el.value)
    })
    select(saved())
  }
  document.addEventListener('DOMContentLoaded',ready)
  window.addEventListener('pageshow',e=>{if(e.persisted) select(saved())})
  window.addEventListener('storage',e=>{if(e.key===key)select(e.newValue)})
})()
