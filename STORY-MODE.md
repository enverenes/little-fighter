# Story mode: Kade’s Journey

Kade begins on Harbor Road, where Mara asks him to ring the warning bell before the fishing boats leave. Raiders steal its bronze heart: the Tidebrand, reforged after the Salt War to keep Nacre’s drowned resonators silent. Kade follows the stolen heart across five acts, learning to bring people together rather than prove he can win every fight alone.

The campaign keeps **20 encounters, five recruitable heroes, 12 relics and four named bosses**. Each act has an opening fight, a route choice, a signature story event and a closing fight. A playable opening and a playable return to Harbor frame the journey without adding combat encounters.

## The five acts

| Act | Place | Third encounter | Closing fight | Recruit |
| --- | --- | --- | --- | --- |
| The Stolen Bell | Harbor Road | Release two mooring locks and defend the last ferry | The Toll, an elite brute | Ronin |
| Chains of Salt | Saltworks | Secure the prison pump wheel | Morrow, the Chain Warden | Bastion |
| Lanterns Below | Ember Foundry | Open two cooling seals and escape the steam lanes | Sevrin, the Stillhand | Sora |
| The Glass Tempest | Storm Bridge | Hold the crossing for three refugee groups | Veyra, the Glass Tempest | Kaito |
| A Bell for the Living | Pearl Sanctum | Break three anchors and their released guards | Nacre, the Hollow Regent | Isana |

The third encounters use existing movement and attacks. Breakable props require two distinct player-controlled hits; skills, projectiles, thrown items and player clones can contribute. Computer companions cannot finish an objective for the player. Props do not block movement, and civilians are untargetable scenery.

The pump wheel requires six cumulative seconds nearby without a guard within its contest radius. The bridge requires eight safe seconds for each group. Leaving the marked position or allowing a guard close pauses progress. The Foundry alternates narrow steam lanes: a 90-tick warning, 30 active ticks, and at most eight damage per fighter per activation. One lane always remains safe. Breaking both seals stops the steam; the player then clears the guards and reaches the east exit. The three Sanctum anchors release finite guard groups in sequence.

Objective progress uses simulation ticks. Dialogue, pause, and Journey & build stop those timers. An encounter clears only when its guard force and objective are both complete.

## Roads that matter later

Every act still offers rescue/recovery or a harder challenge/relic road. Rescue roads recover 25 HP and 30 MP after victory. Challenge roads add an elite, offer four relics rather than three, and grant a reroll. Neither road is a morality score.

| Decision | Later consequence |
| --- | --- |
| Harbor fishing quarter | Its families guide the first group across Storm Bridge before the party arrives. |
| Harbor convoy | Its manifest exposes a gap in the Saltworks pump defense: one pikeguard is absent. |
| Saltworks prison sluice | Freed workers open the first Foundry cooling seal. |
| Saltworks wheelhouse | The interrupted supply line draws Sevrin’s pikeguard escort away. |
| Storm Bridge lantern crossing | Veyra silences the first Sanctum anchor in advance. |
| Storm Bridge glass belfry | Each anchor guard group containing a Cinder Keeper loses one. |

All five route choices receive specific camp or ending acknowledgments. Foundry workers help rebuild, the pressure-vault orders expose Nacre’s sacrifice, and the final refuge/treasury decision changes the return-home account.

## Recruitment and unlocks

Fresh profiles start with **Kade**. Attack a captive’s ropes twice to recruit them. Ronin replaces the old Act 1 Kade captive; the remaining recruits are Bastion, Sora, Kaito and Isana. A hero becomes permanently unlocked when the rescue encounter clears, or immediately if freed after it is already safe. A failed attempt does not permanently unlock a rescue made during that attempt.

Earned hero unlocks govern **Story and Survival**. Training exposes the full test roster. Versus retains its existing available roster and online play retains its base hero roster. Defeating named bosses continues to unlock their replay fighters. Existing valid profiles keep all six previously available heroes and every earned boss, record, discovery and completion.

A rescued friend immediately fights alongside the player, carrying their HP, MP, ultimate charge, equipment and statistics between encounters. Friends cannot hurt each other. Fight, Come and Stay orders remain available. Camps restore standing companions by 35% of maximum HP, revive fallen companions at half health and refill their MP. Additional standing companions bring extra enemy guards, retaining the existing crowd limits.

On a hero-led replay, Kade accompanies another starting hero. A fighter already in the party or under player control never appears as a duplicate captive. Boss-led replays use the shared narrative; they do not add bespoke boss protagonist arcs.

## Camp and changing leaders

Camps follow the first four acts, with a fifth preparation camp before Nacre so Isana can lead immediately. A short conversation develops a companion’s relationship with Kade and acknowledges the road taken.

Select a recruited leader and one preparation, then depart. The choices commit together once:

- **Tend your wounds:** heal the selected leader by 60% of maximum HP.
- **Listen to the bell:** heal 20% and gain 40 ultimate charge.
- **Sharpen your resolve:** heal 20% and gain Honed Edge, unless already capped.

Each preparation restores the leader’s MP and applies normal companion recovery. The previous leader becomes a companion. Health condition, energy, charge, equipment and statistics belong to each fighter. The shared relic build belongs to the controlled fighter, with health and energy ratios preserved when converting between base companion and upgraded player stats.

Switching never reapplies healing pickups, energy grants, ultimate-charge pickups, or the one-use Second Wind. Instant relic effects and persistent modifiers are separate.

## Relics, challenges and combat

There are 12 relics: Iron Heart, Battle Brew, Honed Edge, Deep Well, Quickstep, Storm Seal, Blood Pearl, Salt Guard, Tide Charm, Second Wind, Spell Thread and Hunter’s Mark. Their combat values and stack limits remain defined in the campaign data. Capped relics leave the reward pool; irrelevant healing/charge pickups are omitted. Every new run begins with one reroll.

Optional encounter challenges reward speed, avoiding damage, guarding or landing skills. A successful challenge adds 250 score and one reroll. Grades and score reflect survival, speed, encounter type and the challenge. The final Nacre fight provides its report and boss unlock, then sends the party home rather than offering an unusable final relic.

Story enemies continue to engage simultaneously. Skirmishes, ambushes, elites, two-patrol gauntlets and boss telegraphs retain their combat behavior. Machinery and story consequences are local to Story; network messages and competitive combat rules do not change.

## Difficulty, defeat and saves

| Difficulty | Enemy health | Hit damage | Defeat behavior |
| --- | --- | --- | --- |
| Journey | Standard | 90% | Retry the current encounter from its entrance. |
| Veteran | 115% | Standard | End the run; begin again at Act 1. |
| Tempest | 130% | 115% | End the run; unlocked by completing the story. |

Journey restores the same seed, route, resources, equipment, relics, party, statistics and objective entrance. Failed-attempt rescues, rewards and damage are discarded. Retry does not heal the player or roll an easier encounter. An in-memory entrance snapshot permits retry when browser storage is unavailable. With storage available, leaving the retry screen for Menu preserves the saved encounter.

The journey menu offers Continue saved run. Stable decisions and encounter entrances save automatically; a live fight reloads at its entrance. Reward screens retain their offers and already claimed rewards are not repeated. Starting a new run replaces the active journey only when the fighter is confirmed. Training and Survival do not erase it.

Permanent progress uses profile version 3 under `little-fighter.story.v1`. Active saves use revision 4 under `little-fighter.story-run.v1`, accepting older revisions 2 and 3. Migration preserves fighter identity and resources, including the historical Act 1 Kade rescue, then removes duplicate party identities. Unfinished encounters initialize their new event at the entrance; cleared decisions stay cleared. Stored dialogue HTML is never trusted: scene cards are rebuilt from authored content.

## The return to Harbor

After Nacre, the party returns to the same Harbor at dawn. Mara greets them, survivors appear along the quay, and approaching companions opens optional personal resolutions. The player strikes the restored bell to finish. Kade accepts that strength includes needing other people; the others find a place for their debts, oaths, burdens, secrets and grief in the living world.

Opening, arrival and ending are separate scenes. Each supports skipping without losing earned progress. The run is not marked complete until the final bell resolution closes.

## Verification

The implementation is checked with type checks, automated tests, the production build, artwork budgets, the phone benchmark and actual rendered browser captures. Narrative tests cover all hero/act combinations, both routes, cast-aware intros, relevant companion reactions, distinct arrival and ending scenes, and shared boss replays. Progression tests cover migration, permanent unlocks, safe relic transfer, storage failures and duplicate identities. Integration tests exercise the full campaign and difficulty-specific defeat handling.

The canonical exchanges live in `src/story-scenes.ts`; event definitions and route effects are in `src/story-objectives.ts`. The artwork and generation record is in `artwork/KADE-JOURNEY.md`.
