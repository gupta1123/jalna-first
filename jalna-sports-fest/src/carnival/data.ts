export const youth = ['Under-14 Boys','Under-14 Girls','Under-17 Boys','Under-17 Girls'];
export type Sport = { name: string; icon: string; desc: string; fee: number; size: number; categories: string[]; prize: string; mixedPrize?: string; format: string[]; slots: number[]; scoring?: any };
const staticSports: Sport[] = [
 {name:'Cricket',icon:'cricket',fee:6000,size:8,categories:['Open Men','Open Women'],prize:'21,000 / 11,000',desc:'Big hits. Bigger team spirit.',format:['4 overs per side','6 overs per side','8 overs per side'],slots:[35,55,75,85]},
 {name:'Football',icon:'football',fee:5000,size:7,categories:['Open Men'],prize:'15,000 / 7,500',desc:'Fast feet. One shared goal.',format:['2 × 5 minutes','2 × 8 minutes','2 × 12 / 15 minutes'],slots:[15,25,35,40]},
 {name:'Basketball',icon:'basketball',fee:5000,size:7,categories:['Open Men','Open Women'],prize:'15,000 / 7,500',desc:'Own the court. Lift your team.',format:['1 × 5 minutes','1 × 10 minutes','3 × 6 / 7 minutes'],slots:[12,20,35,40]},
 {name:'Lawn Tennis',icon:'tennis',fee:500,size:1,categories:[...youth,'Open Men','Open Mixed Doubles'],prize:'5,100 / 3,100',mixedPrize:'7,100 / 5,100',desc:'Every point is a new beginning.',format:['10-point match tiebreak','1 FAST4 set','Best of 3 FAST4 sets'],slots:[15,35,75,90]},
 {name:'Kho-Kho',icon:'kho',fee:0,size:12,categories:youth,prize:'21,000 / 11,000',desc:'Rooted in tradition. Built on speed.',format:['1 inning · 4-minute turns','1 inning · 6-minute turns','2 innings · 7-minute turns'],slots:[15,25,45,50]},
 {name:'Chess',icon:'chess',fee:500,size:1,categories:[...youth,'Open Combined'],prize:'5,100 / 3,100',desc:'Make your next move count.',format:['2 games · 5 min/player','2 games · 15 min/player','2 games · 20 / 25 min/player'],slots:[30,75,95,115]},
 {name:'Archery',icon:'archery',fee:0,size:1,categories:youth,prize:'5,100 / 3,100 / 2,100',desc:'Find your focus. Hit your mark.',format:['3 arrows per archer','9 arrows per archer','Up to 15 arrows · set scoring'],slots:[10,20,30,35]},
 {name:'Table Tennis',icon:'tt',fee:500,size:1,categories:[...youth,'Open Men','Open Mixed Doubles'],prize:'5,100 / 3,100',mixedPrize:'7,100 / 5,100',desc:'Small table. Extraordinary reflexes.',format:['1 game to 11','Best of 3 games','Best of 5 games'],slots:[10,25,45,50]}
];
/** The sports shown on the site. They start as the bundled copy above and are replaced, in place, by the live list as soon as the backend answers. */
export const sports: Sport[] = [...staticSports];
const liveRoster = new Map<string, number>();
const indian = new Intl.NumberFormat('en-IN');
const prizeText = (prizes: unknown) => (Array.isArray(prizes) && prizes.length ? prizes.map(n => indian.format(Number(n))).join(' / ') : '');

/** Turns the backend's public sports into the shape the pages already use, and swaps them in. */
export function applyLiveSports(live: any[]) {
  if (!Array.isArray(live) || !live.length) return false;
  liveRoster.clear();
  const adapted: Sport[] = live.map((sport: any) => {
    const categories: any[] = sport.categories || [];
    for (const category of categories) if (category.event && Number.isFinite(category.rosterMax)) liveRoster.set(category.event, category.rosterMax);
    const singles = categories.filter(c => !String(c.name).includes('Doubles'));
    const open = categories.find(c => !String(c.name).startsWith('Under-') && !String(c.name).includes('Doubles'));
    const withPrize = categories.find(c => Array.isArray(c.prizes) && c.prizes.length && !String(c.name).includes('Mixed'));
    const mixed = categories.find(c => String(c.name).includes('Mixed') && Array.isArray(c.prizes) && c.prizes.length);
    const before = staticSports.find(item => item.name === sport.name);
    return {
      name: sport.name,
      icon: sport.icon,
      desc: sport.description || '',
      fee: Number(open?.fee ?? 0),
      size: Math.max(1, ...singles.map(c => Number(c.rosterMax) || 1)),
      categories: categories.map(c => c.name),
      prize: prizeText(withPrize?.prizes),
      mixedPrize: prizeText(mixed?.prizes) || undefined,
      format: sport.formats || [],
      slots: before?.slots || [],
      scoring: sport.scoring,
    };
  });
  sports.splice(0, sports.length, ...adapted);
  return true;
}

/** The committee's approved entry fees, used only until the live list arrives. Anything not listed is still to be announced. */
const APPROVED_FEES: Record<string, number> = {
  'Cricket|Open Men': 6000, 'Cricket|Open Women': 6000, 'Football|Open Men': 5000, 'Basketball|Open Men': 5000, 'Basketball|Open Women': 5000,
  'Lawn Tennis|Open Men': 500, 'Table Tennis|Open Men': 500, 'Chess|Open Combined': 500,
};
export const approvedFee = (event: string): number | null => APPROVED_FEES[event] ?? null;

export const eventId=(sport:string,category:string)=>sport+'|'+category;
export const rosterSize=(s:any,c:string)=>liveRoster.get(eventId(s.name,c))??(c.includes('Doubles')?2:s.size);
export const isYouth=(c:string)=>c.startsWith('Under-');
export function ageOn(dob:string){const d=new Date(dob+'T00:00:00Z');return 2026-d.getUTCFullYear()-((d.getUTCMonth()>11||(d.getUTCMonth()===11&&d.getUTCDate()>18))?1:0)}
export function createDraw(entries:{id:string,name:string}[],random=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296){
 if(entries.length<2||entries.length>128)throw new Error('A draw needs 2–128 confirmed entries.');
 const e=[...entries];for(let i=e.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[e[i],e[j]]=[e[j],e[i]];}
 let n=2;while(n<e.length)n*=2;const byes=n-e.length;const first:any[]=[];let k=0;
 for(let i=0;i<n/2;i++){const a=e[k++],b=i<byes?null:e[k++];first.push({a:a.id,b:b?.id??null,winner:b?null:a.id,bye:!b,score:'',time:'',court:''})}
 const rounds=[first];while(rounds.at(-1)!.length>1)rounds.push(Array.from({length:rounds.at(-1)!.length/2},()=>({a:null,b:null,winner:null,score:'',time:'',court:''})));
 const draw={entries:e,rounds};propagate(draw);return draw;
}
export function propagate(draw:any){for(let r=1;r<draw.rounds.length;r++)draw.rounds[r].forEach((m:any,i:number)=>{const a=draw.rounds[r-1][i*2].winner,b=draw.rounds[r-1][i*2+1].winner;if(m.a!==a||m.b!==b){m.a=a;m.b=b;m.winner=null;m.score='';}});return draw}

/** What happens on each of the three days, used when the live dates are not yet loaded and as copy for live days. */
export const DAY_COPY:string[][]=[['Open & compete','Opening rounds and concurrent competition.'],['Build the momentum','Brackets progress through the quarterfinals.'],['Showcase & celebrate','Late-stage matches, finals and recognition.']];
export const FALLBACK_DAYS:string[][]=[['08','FRIDAY',...DAY_COPY[0],'JANUARY'],['09','SATURDAY',...DAY_COPY[1],'JANUARY'],['10','SUNDAY',...DAY_COPY[2],'JANUARY']];
