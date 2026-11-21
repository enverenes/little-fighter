import {CHARACTERS,type CharacterDef} from './characters';
import {BOSS_UNLOCKS,readStorySave,type BossUnlock} from './campaign';
import {STORY_ENEMIES,storyEnemyDef} from './story-enemies';

/** Playable bosses keep their authored sprites and moves, with player-sized stats. */
export function playableBoss(boss:BossUnlock):CharacterDef {
  const enemy=storyEnemyDef(boss),base=CHARACTERS.find(c=>c.id===STORY_ENEMIES[boss].base)!;
  return {...enemy,maxHp:base.maxHp+12,walkSpeed:base.walkSpeed,walkSpeedZ:base.walkSpeedZ,runSpeed:base.runSpeed,
    mpRegen:base.mpRegen,punchDamage:base.punchDamage,
    kit:enemy.kit,
    attackOverrides:{
      punch1:{startup:7,active:5,recovery:8,reach:boss==='warden'?50:boss==='sevrin'?52:44},
      punch2:{startup:9,active:5,recovery:9,reach:boss==='warden'?56:boss==='sevrin'?58:48},
      finisher:{startup:12,active:6,recovery:14,reach:boss==='warden'?60:54},
      runatk:{startup:8,reach:56},jumpatk:{startup:8,reach:50},
      slam:{startup:16},dashatk:{startup:8,reach:54},special:{startup:12},cast:{startup:15},whirl:{startup:6,reach:58},
    },
    tagline:STORY_ENEMIES[boss].description.split('.')[0],
    lore:enemy.lore};
}
export function playableRoster(includeUnlocks=true,practice=false,progression=true):CharacterDef[] {
  if(!includeUnlocks)return CHARACTERS;
  const save=readStorySave(),bosses=save?.bosses??[],heroes:readonly string[]=save?.heroes??['kade'];
  return [...CHARACTERS.filter(c=>practice||!progression||heroes.includes(c.id)),...BOSS_UNLOCKS.filter(b=>practice||bosses.includes(b)).map(playableBoss)];
}
export function rosterKey(def:CharacterDef):string {return def.spriteId?.startsWith('enemy-')?def.spriteId:def.id;}
/** Resolve saved identities independently of the current selection policy. */
export function fighterDef(key:string):CharacterDef|undefined {
  const hero=CHARACTERS.find(c=>c.id===key);if(hero)return hero;
  const boss=BOSS_UNLOCKS.find(b=>`enemy-${b}`===key);return boss?playableBoss(boss):undefined;
}
