import { adaptSports, type Sport } from "./public-data";
export type { Sport } from "./public-data";

// Shared with the legacy organiser view. Public values come exclusively from the API.
export const sports: Sport[] = [];
export function applyLiveSports(value: unknown) {
  const next = adaptSports(value);
  sports.splice(0, sports.length, ...next);
  return next;
}
export const approvedFee = (event: string) => sports.flatMap(sport => sport.categoryDetails).find(category => category.event === event)?.fee ?? null;

export const eventId=(sport:string,category:string)=>sport+'|'+category;
export const rosterSize = (sport: Sport, category: string) => sport.categoryDetails.find(item => item.name === category)?.rosterMax ?? null;
export const isYouth=(c:string)=>c.startsWith('Under-');
export function ageOn(dob: string, reference: string) { const date = new Date(dob + "T00:00:00Z"), at = new Date(reference + "T00:00:00Z"); return at.getUTCFullYear() - date.getUTCFullYear() - ((date.getUTCMonth() > at.getUTCMonth() || (date.getUTCMonth() === at.getUTCMonth() && date.getUTCDate() > at.getUTCDate())) ? 1 : 0); }
export function createDraw(entries:{id:string,name:string}[],random=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296){
 if(entries.length<2||entries.length>128)throw new Error('A draw needs 2–128 confirmed entries.');
 const e=[...entries];for(let i=e.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[e[i],e[j]]=[e[j],e[i]];}
 let n=2;while(n<e.length)n*=2;const byes=n-e.length;const first:any[]=[];let k=0;
 for(let i=0;i<n/2;i++){const a=e[k++],b=i<byes?null:e[k++];first.push({a:a.id,b:b?.id??null,winner:b?null:a.id,bye:!b,score:'',time:'',court:''})}
 const rounds=[first];while(rounds.at(-1)!.length>1)rounds.push(Array.from({length:rounds.at(-1)!.length/2},()=>({a:null,b:null,winner:null,score:'',time:'',court:''})));
 const draw={entries:e,rounds};propagate(draw);return draw;
}
export function propagate(draw:any){for(let r=1;r<draw.rounds.length;r++)draw.rounds[r].forEach((m:any,i:number)=>{const a=draw.rounds[r-1][i*2].winner,b=draw.rounds[r-1][i*2+1].winner;if(m.a!==a||m.b!==b){m.a=a;m.b=b;m.winner=null;m.score='';}});return draw}
