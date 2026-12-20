import type { StoryCard, StoryRun } from './campaign';

const keepers = ['mara','enemy-warden','enemy-sevrin','enemy-glasswitch','enemy-regent'];
const acts = [
  ['Mara','Kade, listen.','Three knocks on the hull. That’s how my brother Ilen asks for the harbor light in fog. Ring the bell once so he knows we’re here.'],
  ['Morrow','Chain duty','I used to turn that wheel myself. Then I put one man in irons so I could go home to sleep. The next day I did it again.'],
  ['Sevrin','The order','That brass plate in the furnace carries the order to shut the sea gate. Rub the soot off the signature. You know her handwriting.'],
  ['Veyra','The glass choir','The bridge sings in my mother’s voice. She’s been dead eleven years. Give me until the last lantern crosses. I want to hear the end.'],
  ['Nacre','Pearl Sanctum','Every morning your bell struck once. Every morning we struck back. How many years did you think that sound was just the tide?'],
];
const duels = [
  'The Regent paid us to steal a bell. Nobody said there were people inside it.',
  'I shut the gate on a hundred voices. Now every chain in this yard rattles in time with them.',
  'Mara chose the harbor. I chose the foundry. Put your hand on that valve and tell me who you’d flood.',
  'There. That’s her last note. If I break the glass to save the bridge, I lose her twice.',
  'I can lift my streets for one minute. One minute of sunlight. All it costs is yours.',
];
export function bellScene(card:StoryCard, run:StoryRun) {
  const i=run.chapter;
  const [speaker,title,line]=acts[i];
  if(card.kind==='opening' && card.scene==='theft')
    return {speaker:'Kade',title:'A hollow note',portrait:'kade',line:'The rope went slack. That cart has the bronze heart! Mara, keep the pilot lamp lit. I’ll get the families onto the last ferry.'};
  if(card.kind==='opening'||card.kind==='intro')
    return {speaker,title,line,portrait:keepers[i]};
  if(card.kind==='boss' && run.encounter===3)
    return {speaker:i?speaker:'Toll guard',title:card.title,line:duels[i],portrait:i?keepers[i]:'enemy-bruiser'};
  if(card.kind==='epilogue-talk' && card.scene==='return')
    return {speaker:'Mara',title:'Three knocks',portrait:'mara',line:'I signed the order, Kade. I thought the streets below were empty. Wait. Hear that? Ilen’s out there. Take the lamp down to the slip.'};
  if(card.kind==='ending'){
    const saved=run.routes.filter(r=>r==='refuge').length;
    return {speaker:'Kade',title:card.title,portrait:'kade',line:
      (saved>=3?'The families we brought back carved every name from the drowned court into the bell.':saved?'We melted the broken chains into letters. The families we saved helped spell the names.':'We stripped the Regent’s vaults for bronze. It took all winter to cast those names.')+
      ' Now we ring it twice. Once for the boats. Once for the streets below.'};
  }
  return null;
}
