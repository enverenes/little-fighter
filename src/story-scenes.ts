import { arenaSource, chapterArena } from './arena-registry';
import { STORY_ENEMIES } from './story-enemies';
import { CAMPAIGN, storyEncounter, type StoryCard, type StoryRun } from './campaign';
import { CHARACTERS, type CharacterDef } from './characters';

export interface DialogueBeat { speaker: string; role: string; line: string; portrait?: string }
const heroKey = (hero: CharacterDef) => hero.spriteId ?? hero.id;
const heroBeat = (id: string, line: string, role = 'COMPANION'): DialogueBeat => {
  const hero = CHARACTERS.find(h => h.id === id);
  const boss = id.startsWith('enemy-') ? STORY_ENEMIES[id.slice(6) as keyof typeof STORY_ENEMIES] : undefined;
  return { speaker: hero?.name ?? boss?.name ?? 'The coast', role, line, ...(hero || boss ? { portrait: id } : {}) };
};
const leadBeat = (hero: CharacterDef, line: string): DialogueBeat => ({ speaker: hero.name, role: 'YOUR FIGHTER', portrait: heroKey(hero), line });
const kade = (line: string) => heroBeat('kade', line, 'THE FALCON OF THE DOCKS');
const mara = (line: string): DialogueBeat => ({ speaker: 'Mara', role: 'HARBOR KEEPER', portrait: 'mara', line });
const coast = (line: string, role = 'THE SUNDERED COAST'): DialogueBeat => ({ speaker: 'The coast', role, line });
const boss = (id: string, line: string) => heroBeat(`enemy-${id}`, line, 'ADVERSARY');
const present = (run: StoryRun, hero: CharacterDef, id: string) => heroKey(hero) === id || id === 'kade' || run.allies.some(a => a.fighter === id);

const personalOpenings: Record<string, string[]> = {
  kade: ['That ferry carries my neighbors. We get them out, then find the cart.', 'No one belongs on a chain. We stop the pumps first.', 'He counts pressure. I can count the people he left inside.', 'We hold the crossing. Every lantern gets to the other side.', 'We have come this far together. We go home the same way.'],
  ronin: ['I left a village once because I thought I owed it distance. I will stay for this one.', 'I know the sound of an order people are afraid to question.', 'A life is not a number on his gauge.', 'The people behind us are the reason to keep walking.', 'A debt can end. I will not let his grief decide who pays it.'],
  bastion: ['A harbor wall means nothing if its people cannot leave.', 'I served these gates. Today I open them.', 'The workers are still inside. That is the only order I need.', 'Let the storm strike my shield. Keep those families moving.', 'The old oath guarded a blade. The new one guards the people it became a bell for.'],
  sora: ['The bell has gone quiet. I can still hear the people calling.', 'Every wheel turns against the current. We can take their weight away.', 'I tried to hold these seals alone. This time, I have help.', 'Let Veyra hear the crossing. A living voice can break her spell.', 'The tide is not mine to carry alone. Stay close.'],
  kaito: ['My grandmother called that bell an old sword with a kinder job.', 'Secrets will not open a single cell. We need the wheel.', 'The heart is still whole. Sevrin needs its note, not its bronze.', 'I kept my grandmother’s secret. Now I will carry the truth across.', 'Nacre can repeat the past. He cannot give it a morning.'],
  isana: ['I have seen a harbor wait for boats that never return. Launch that ferry.', 'A locked gate does not make the sea merciful.', 'People are trapped behind those valves. Revenge can wait.', 'A lantern on shore is a promise. We do not let it go out.', 'My father is gone. The families behind us are not. I know which way to pull.'],
};
const personalOpening = (hero: CharacterDef, chapter: number) => personalOpenings[heroKey(hero)]?.[chapter] ?? 'The road belongs to the people who need it. Let us through.';

const intros: DialogueBeat[][] = [
  [mara('After the Salt War, we reforged the Tidebrand into the bell’s heart. Its note kept Nacre’s drowned engines asleep.'),
    boss('regent', 'Three days we knocked on the underside of that gate. Up here you rang a bell for the dead. We could hear you.'),
    mara('He has the heart. His raiders are blocking the ferry, and Ronin is bound beside the road.')],
  [coast('Prisoners turn the pumps that expose Nacre’s sea road. Bastion is chained among them for opening a cell.'),
    boss('warden', 'The last time I opened a gate, the tide took a street. I will not make that mistake again.'),
    kade('Those people are still alive, Morrow. Look at them before you shut another door.')],
  [coast('Sevrin has mounted the stolen heart inside his pressure engine. Sora is still trying to get the last workers out.'),
    boss('sevrin', 'The transfer is complete. The coast is a necessary loss.'),
    kade('You can tell me your numbers after everyone is outside.')],
  [boss('glasswitch', 'Do you hear them? The streets we lost. The people the war took.'),
    coast('Below Veyra’s glass bells, living families wait with guttering lanterns. Kaito lies bound at the bridge approach.'),
    kade('Then listen down here, too. They are asking you to let them cross.')],
  [boss('regent', 'My people waited in darkness while yours built another city above them. I will not abandon them again.'),
    coast('The bell heart beats inside Nacre’s empty armor. Three anchors feed its note into the sea.'),
    kade('Isana came here alone. We find her, break the anchors, and bring our people home.')],
];

export function openingBeats(stage: 'greeting' | 'theft', hero: CharacterDef): DialogueBeat[] {
  if (stage === 'greeting') return [
    mara('See the blue boat? That’s Ilen. Your sister’s taking the early tide. I put her bowl by the stove.'),
    kade('She said she could find this dock blind. I bet her breakfast she couldn’t.'),
    mara('Ring once when the channel is clear. If she knocks three times on the hull, she needs a light to follow.'),
    heroKey(hero) === 'kade' ? kade('Leave it there. She’ll come in hungry.') : leadBeat(hero, 'I will ring it. Kade can finish fixing that rail.'),
  ];
  return [
    coast('The familiar note breaks in the air. Raiders tear the bronze heart from the bell and drag it toward the salt road.'),
    boss('regent', 'At last. Let the shore hear what it buried.'),
    mara('The heart was the Tidebrand, reforged after the war. Without its note, the drowned resonators are waking.'),
    kade('I know every door on this road. I will not let him take them.'),
    mara('Then start with the ferry. Bring the people home with the bell.'),
  ];
}

const recruitment: Record<string, [string, string, string]> = {
  ronin: ['I drew their patrol away from the ferry. The ropes were not part of the plan.', 'You bought those families time. You do not owe us your life on top of it.', 'Then let me walk beside you, Kade. I have walked alone long enough.'],
  bastion: ['Morrow ordered the cells sealed. I opened them. He called it a broken oath.', 'Sounds like the first useful thing that oath has done all day.', 'An oath should be a shelter, not a chain. I will help you open the rest.'],
  sora: ['I held the cooling seal until the workers escaped. When my hands failed, they caught me.', 'Next time, ask for another pair of hands before yours give out.', 'I am not used to asking. Stay close; I will try.'],
  kaito: ['My grandmother knew the Tidebrand became the bell. I promised I would never tell anyone.', 'The coast is sinking, Kaito. A promise that hurts people needs another look.', 'Then here is the truth: the anchors can be broken. I will show you the way.'],
  isana: ['I followed the bell here for a weapon. I thought it could avenge my father.', 'There are still boats trying to get home. Help me give them somewhere to land.', 'My line can pull people out as well as drag monsters down. I will walk with you.'],
  kade: ['I was beginning to think I would have to bite through those ropes.', 'The road is still full of people who need you. Come on.', 'Right. We get everyone home. Then I will complain about the rope.'],
};
export function recruitmentBeats(heroId: string, leader: CharacterDef): DialogueBeat[] {
  const lines = recruitment[heroId] ?? ['I can still fight.', 'Then walk with us.', 'Together, to the harbor.'];
  return [heroBeat(heroId, lines[0]), heroId === 'kade' ? leadBeat(leader, lines[1]) : kade(lines[1]), heroBeat(heroId, lines[2])];
}

const routeLines: [string, string][] = [
  ['The dock families have taken the high road. Their lanterns will reach Storm Bridge ahead of us.', 'The convoy manifest marks a gap beside the pumps. We can pass one pikeguard without meeting his line.'],
  ['The freed pump crew knows the foundry valves. They have gone ahead to disable a pressure seal.', 'The broken supply line has drawn Sevrin’s pikeguard escort away from his engine.'],
  ['The furnace workers are outside. At dawn, they will have hands enough to rebuild their quarter.', 'Nacre’s written order is safe in our pack. The coast will know who chose to sacrifice it.'],
  ['Veyra saw the families we guided. She has promised to open one of Nacre’s anchors for them.', 'The storm amplifiers are silent. Fewer Cinder Keepers will answer the sanctum’s call.'],
  ['The refuge stair is open. The last families have a road above the water.', 'The stolen bells are free of the treasury. We will bring them back to the harbors they belong to.'],
];
export function routeAcknowledgement(run: StoryRun, chapter = run.chapter): string {
  const route = run.routes[chapter];
  return route ? routeLines[chapter][route === 'refuge' ? 0 : 1] : 'For a moment, the road is quiet. There is still time to look after one another.';
}

const campReflections: Record<string, string[]> = {
  ronin: ['I kept thinking the debt would end if I fought hard enough. Those families thanked me for staying.', 'Bastion opened the cells. Perhaps neither of us is the oath we were given.', 'Sevrin watched his engine break. I watched the workers reach for one another.', 'I thought walking alone kept others safe. It mostly kept me from hearing them.', 'Whatever happens in the sanctum, I am glad this road was not mine alone.'],
  bastion: ['A ferry is a kind of wall, too. It puts safety within reach.', 'Morrow held the gate open with his own hands. I knew he still remembered how.', 'I can guard a person who is resting. Sora does not have to prove she never tires.', 'My order is gone. The people at this fire are here. I know whom to stand beside.', 'No law gave me this duty. I chose it. That makes it worth keeping.'],
  sora: ['The bell used to carry one note across the whole harbor. I miss that simple sound.', 'The pumps are quiet. I can hear the tide finding its own rhythm again.', 'When the seal broke, I reached for help. Someone was already there.', 'Veyra used her last note to hold the bridge. Power can learn another purpose.', 'If my hands shake tomorrow, I will say so. Promise you will do the same.'],
  kaito: ['My grandmother trusted me with a secret. I wish she had told me when to stop keeping it.', 'The freed workers did not ask for a legend. They asked where the next door was.', 'The heart is still a bell, even inside his engine. We can bring its old note back.', 'I told the families the truth. They were frightened, then they helped one another cross.', 'When we get home, I will tell the whole story. No missing pieces this time.'],
  isana: ['I used to count the boats that never came back. Today I counted the ones that left safely.', 'A gate can be opened. I keep forgetting some losses can still be prevented.', 'The workers carried a stranger out of that smoke. My father would have done the same.', 'Every lantern looks like the one I left burning for my father. These people can still answer theirs.', 'Nacre wants the dead to speak. I understand. I will not feed the living to that wish.'],
};
const campKade = [
  'I counted every head on the ferry twice. No Ilen. Ronin says she turned the blue boat back for the people on the mudflats.',
  'Morrow showed me the Salt War gate ledger. The order to bar the lower channel has Mara’s thumbprint on it. I know that print. It’s on my adoption papers.',
  'A worker gave me this scrap of blue paint. Ilen scraped the hull getting his daughter aboard. He wanted me to pay for the scratch. First time I’ve laughed all night.',
  'Three knocks under the bridge. Then three more, farther out. She’s rowing people home in the dark.',
  'Mara sealed a gate to save my street. Nacre heard the bolts go across. When he asks me about it, I owe him a straight answer.',
];
const campAnswers = [
  'Stay for breakfast when this is over. Mara always makes too much.',
  'Then tomorrow we keep choosing the people in front of us.',
  'You do not have to earn your place here by wearing yourself out.',
  'Let the past have its say. We still get to answer.',
  'We bring the heart home. And we come back with it.',
];
export function campBeats(run: StoryRun, leader: CharacterDef): DialogueBeat[] {
  const order = [['ronin','bastion'], ['bastion','ronin'], ['sora','ronin'], ['kaito','sora'], ['isana','kaito']][run.chapter];
  const companion = order.find(id => present(run, leader, id));
  const beats = [kade(campKade[run.chapter])];
  if (companion) beats.push(heroBeat(companion, campReflections[companion][run.chapter]), kade(campAnswers[run.chapter]));
  else beats.push(mara('You do not have to carry the whole coast alone. The people you help will find their own way to help back.'));
  beats.push(coast(routeAcknowledgement(run), 'THE ROAD YOU CHOSE'));
  if (heroKey(leader) !== 'kade') beats.push(leadBeat(leader, personalOpening(leader, run.chapter)));
  return beats;
}

const epilogues: Record<string, [string, string, string]> = {
  kade: ['You fixed the bell, Kade. The west rail is still crooked.', 'Then I know what I am doing tomorrow. Breakfast first?', 'Breakfast for everyone. You brought quite a few people home.'],
  ronin: ['I have a name for the blade now. Homeward.', 'You could just stay a while. Save it the walk.', 'I think I will. A debt is a poor reason to leave people who want you here.'],
  bastion: ['There is room beside the quay for a shelter. No locked gate. No oath required.', 'Mara will put you to work before the armor dries.', 'Good. Let the wall be useful for once.'],
  sora: ['The tide is quiet. For the first time in years, I am not holding it there.', 'You can rest. We will wake you if the sea gets ideas.', 'I know. That is why I can close my eyes.'],
  kaito: ['I told the children what the bell used to be. They asked why anyone would rather have a sword.', 'Smart children. Terrible audience for your sword tricks.', 'I will teach them the footwork anyway. And the whole story.'],
  isana: ['I left a lantern for my father. Then I helped bring the fishing boats in.', 'You can remember him and still come home.', 'I know that now. Tomorrow, I will take the living out to sea.'],
};
export function companionEpilogueBeats(heroId: string): DialogueBeat[] {
  const lines = epilogues[heroId] ?? ['The coast has another morning.', 'We earned it together.', 'Then let the bell ring.'];
  if (heroId === 'kade') return [mara(lines[0]), kade(lines[1]), mara(lines[2])];
  return [heroBeat(heroId, lines[0], 'DAWN'), kade(lines[1]), heroBeat(heroId, lines[2], 'DAWN')];
}
/** Arrival leaves room for the playable walk and optional companion conversations. */
export function harborReturnBeats(run: StoryRun): DialogueBeat[] {
  return [
    mara('Leave the heart here. Listen out past the pilings.'),
    coast('Three knocks. A pause. Three more. The blue boat has no mast. Ilen is tapping the hull with the handle of an oar.'),
    kade('She’s too low in the water. How many did she take aboard?'),
    mara('Count them when they land. Get the pilot lamp from the west rack. Walk it east along the quay. If you lose her in the mist, take the light back to her.'),
    kade('Then we tie her up. Then we ring the bell. In that order.'),
  ];
}
/** This scene follows the bell strike; its language never asks the player to ring again. */
export function epilogueBeats(run: StoryRun, leader: CharacterDef): DialogueBeat[] {
  const personal = epilogues[heroKey(leader)];
  return [
    coast('The restored bell rings across the harbor. For the first time since the theft, the boats answer it with their own small bells.', 'A BELL FOR THE LIVING'),
    mara('Give me the ledger. I’ll hang it here myself. My name goes on the first page, where the children can find it.'),
    kade('I kept count this time. Seventeen aboard. Seventeen on the quay.'),
    heroKey(leader) !== 'kade' && personal ? heroBeat(heroKey(leader), personal[2], 'DAWN') : mara('Your sister wants to know who owes whom breakfast.'),
    kade('Me. I had to light the whole quay for her.'),
    coast(run.routes[4] === 'challenge' ? 'The recovered bells will travel home with the fishing boats. Across the coast, their next note will belong to the living.' : run.routes[4] === 'refuge' ? 'The families from the refuge stair join the others on the quay. A new morning has room for them all.' : 'The harbor gathers to greet the fishing boats. There is room for another morning, and work enough for everyone.', 'THE COAST LIVES'),
  ];
}

const bossReplies: Record<string, [string, string, string]> = {
  warden: ['That gate is already drowning them. Open it while they can still walk.', 'bastion', 'I followed an order until it put me in chains. You can stop before it buries you.'],
  sevrin: ['You left them inside. That is the part your numbers keep missing.', 'sora', 'A seal is meant to hold until people are safe. You turned yours against them.'],
  glasswitch: ['Your city was people, Veyra. Look at the ones trying to cross.', 'kaito', 'The machine repeats a voice. It cannot bring the person home. I should have told you sooner.'],
  regent: ['I read the gate ledger. My street stayed dry because they shut yours in. When I take the heart back, your ledger goes up beside the bell. Anyone can read it.', 'isana', 'I know what it costs to let the dead go. You do not get to make the living pay it.'],
};
const transitionReplies = [
  'We got the ferry out. Now we find the people who could not reach it.',
  'Keep that gate open, Morrow. More people will be coming behind us.',
  'We will bring the heart back. Let the workers take the safe road.',
  'Help the last families across, Veyra. We will finish the road.',
  'No more proving I can win a fight. We are going home.',
];

/** Split narration at sentence boundaries so phone dialogue stays readable. */
function narration(text: string, role: string): DialogueBeat[] {
  const sentences=text.match(/[^.!?]+[.!?]+[”’]?|[^.!?]+$/g)??[text];
  const lines:string[]=[];
  for(const sentence of sentences){
    const line=sentence.trim();if(!line)continue;
    const last=lines.length-1;
    if(last>=0&&lines[last].length+line.length+1<=200)lines[last]+=` ${line}`;
    else lines.push(line);
  }
  return lines.map(line=>coast(line,role));
}
function actOpening(run: StoryRun, hero: CharacterDef): DialogueBeat[] {
  const beats=[...intros[run.chapter]];
  if(run.chapter===0&&present(run,hero,'ronin'))beats[2]=mara('He has the heart. His raiders are blocking the ferry. Ronin knows where they left the cart.');
  if(run.chapter===1&&present(run,hero,'bastion'))beats[0]=coast('Prisoners turn the pumps that expose Nacre’s sea road. Bastion knows the gates—and the man who keeps them shut.');
  if(run.chapter===2&&present(run,hero,'sora'))beats[0]=coast('Sevrin has mounted the stolen heart inside his pressure engine. Sora knows which cooling seals can bring the workers out safely.');
  if(run.chapter===3&&present(run,hero,'kaito'))beats[1]=coast('Below Veyra’s glass bells, living families wait with guttering lanterns. Kaito shows the party the crossing.');
  if(run.chapter===4&&present(run,hero,'isana'))beats[2]=kade('Isana has found the anchors. We break them together, then bring our people home.');
  return [...beats,leadBeat(hero,personalOpening(hero,run.chapter))];
}

export function storyBeats(card: StoryCard, run: StoryRun, hero: CharacterDef): DialogueBeat[] {
  if (card.kind === 'epilogue-talk' && card.scene === 'moored') return [
    coast('The rope comes over short. Kade steps into the water and catches it against his chest.'),
    { speaker: 'Ilen', role: 'PILOT OF THE BLUE BOAT', line: 'Careful with that bow. There’s a boy asleep in it. He finally stopped asking how deep it was.' },
    kade('I heard you knocking under the bridge. I wanted to turn back.'),
    { speaker: 'Ilen', role: 'PILOT OF THE BLUE BOAT', line: 'I heard your lot on the planks. All those feet going the same way. That’s how I found the channel.' },
    mara(routeAcknowledgement(run, 4)),
  ];
  if(card.kind==='opening')return openingBeats(card.scene==='theft'?'theft':'greeting',hero);
  if(card.kind==='recruitment')return recruitmentBeats(card.scene??'ronin',hero);
  if(card.kind==='camp-talk')return campBeats(run,hero);
  if(card.kind==='epilogue-talk')return card.scene==='return'?harborReturnBeats(run):companionEpilogueBeats(card.scene??heroKey(hero));
  if(card.kind==='finale-report')return [coast('The last resonator falls silent. Nacre’s empty armor sinks beneath the retreating tide.'),kade('Pick up the heart. We still have a promise to keep.'),coast('The road to Harbor is open. For the first time all night, nothing follows you.')];
  if(card.kind==='intro')return actOpening(run,hero);
  if(card.kind==='ending')return epilogueBeats(run,hero);
  if(card.kind==='transition'){
    const beats=[...narration(CAMPAIGN[run.chapter].outro,CAMPAIGN[run.chapter].location.toUpperCase()),kade(transitionReplies[run.chapter])];
    if(heroKey(hero)!=='kade')beats.push(leadBeat(hero,personalOpening(hero,run.chapter)));
    beats.push(coast(routeAcknowledgement(run),'THE ROAD YOU CHOSE'));
    return beats;
  }
  const encounter=storyEncounter(run.chapter,run.encounter,run.routes[run.chapter]);
  if(card.kind==='boss'&&encounter.boss){
    const response=bossReplies[encounter.boss];
    const beats=[boss(encounter.boss,encounter.line??card.line),kade(response?.[0]??'Let them through. This road is not yours.')];
    if(response&&present(run,hero,response[1]))beats.push(heroBeat(response[1],response[2]));
    if(heroKey(hero)!=='kade'&&(!response||heroKey(hero)!==response[1]))beats.push(leadBeat(hero,personalOpening(hero,run.chapter)));
    if(beats.length<3)beats.push(coast(encounter.objective,'THE ROAD AHEAD'));
    return beats;
  }
  return [coast(encounter.objective,CAMPAIGN[run.chapter].location.toUpperCase()),leadBeat(hero,encounter.tip),coast(card.line||'Stay together. The next road is ahead.','THE ROAD AHEAD')];
}

export const sceneBackdrop=(chapter:number)=>arenaSource(chapterArena(chapter));
