import { arenaSource } from './arena-registry';
import { preferences, savePreferences, MATCHES, ARENAS, type MatchKind, type ArenaId } from './preferences';
import { MATCH_LABEL, MATCH_HINT, type BattleResult } from './brawl';
import { portraitSource } from './sprites';
import './battle-ui.css';

// Solo battle setup on the fighter select (match type, arena) and the LF2-style result table that
// closes a brawl or a stage run.

const SHORT: Record<MatchKind, string> = { test: 'Test', duel: '1v1', '2v2': '2v2', '1v3': '1v3', ffa: 'FFA', '3v3': '3v3', story: 'Story', stage: 'Endless' };
export const ARENA_LABEL: Record<ArenaId, string> = { harbor: 'Harbor at Dusk', tidegate: 'Moonlit Tidegate', saltworks: 'Quiet Saltworks', foundry: 'Ember Foundry' };
const ARENA_ICON: Record<ArenaId, string> = { harbor: '☀︎', tidegate: '☾', saltworks: '⚙', foundry: '♨' };

export const matchPicker = () => `<div class="segmented compact" role="radiogroup" aria-label="Match type">${MATCHES.map((m) =>
  `<button type="button" role="radio" aria-checked="${preferences.match === m}" data-match="${m}" title="${MATCH_HINT[m]}">${SHORT[m]}</button>`).join('')}</div>`;

export const arenaPicker = (labels = false) => `<div class="segmented compact" role="radiogroup" aria-label="Arena">${ARENAS.map((a) =>
  `<button type="button" role="radio" aria-checked="${preferences.arena === a}" data-arena="${a}" title="${ARENA_LABEL[a]}" aria-label="${ARENA_LABEL[a]}" class="arena-chip">${labels ? `<img src="${arenaSource(a)}" alt=""><span>${ARENA_LABEL[a]}</span>` : ARENA_ICON[a]}</button>`).join('')}</div>`;

/** Store a pick and reflect it on every picker on screen. */
export function pickMatch(m: MatchKind) {
  preferences.match = m; savePreferences();
  document.querySelectorAll<HTMLElement>('[data-match]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.match === m)));
  document.querySelectorAll<HTMLElement>('[data-match-hint]').forEach((el) => { el.textContent = MATCH_HINT[m]; });
}
export function pickArena(a: ArenaId) {
  preferences.arena = a; savePreferences();
  document.querySelectorAll<HTMLElement>('[data-arena]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.arena === a)));
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** The result table: who knocked out whom, damage dealt and taken, energy used, items picked up. */
export function resultsMarkup(r: BattleResult): string {
  const rows = r.rows.map((row) => `<tr class="${row.alive ? '' : 'down'} ${row.you ? 'you' : ''}" style="--tag:${row.color}">
      <th scope="row"><span class="tag-dot"></span><img src="${portraitSource(row.id)}" alt="" width="28" height="28"><span class="who"><strong>${row.you ? 'You' : row.name}</strong><small>${row.label}${row.alive ? '' : ' · K.O.'}</small></span></th>
      <td>${row.stats.kills}</td><td>${Math.round(row.stats.damage)}</td><td>${Math.round(row.stats.taken)}</td><td>${Math.round(row.stats.mp)}</td><td>${row.stats.picks}</td></tr>`).join('');
  const stage = r.kind === 'story' ? `<p class="result-extra">Encounters cleared <b>${r.wave ?? 0}</b> · Enemies defeated <b>${r.wraiths ?? 0}</b></p>` : r.kind === 'stage' ? `<p class="result-extra">Waves held <b>${r.wave ?? 0}</b> · Enemies defeated <b>${r.wraiths ?? 0}</b></p>` : '';
  return `<div class="result-card ${r.outcome}">
    <div class="result-head"><span class="eyebrow">${MATCH_LABEL[r.kind].toUpperCase()} · ${clock(r.seconds)}</span><h2>${r.title}</h2><p>${r.subtitle}</p></div>
    ${stage}
    ${r.storySummary&&!r.retryable?`<div class="story-result-record"><span><b>${r.storySummary.score}</b>Run score</span><span><b>${r.storySummary.challenges}</b>Bonuses completed</span><span><b>${r.storySummary.allies}</b>Friends freed</span><span><b>${r.storySummary.relics}</b>Relics collected</span></div><p class="result-extra">${r.storySummary.difficulty} · ${r.storySummary.rescues} rescue roads · Hero unlocks, boss unlocks, and records are saved.</p>`:''}
    ${r.kind==='story'?'<details class="result-details"><summary>Battle details</summary>':''}<div class="result-table-wrap"><table class="result-table"><thead><tr><th scope="col">Fighter</th><th scope="col" title="Knock-outs">K.O.</th><th scope="col">Damage</th><th scope="col">HP lost</th><th scope="col">MP used</th><th scope="col">Items</th></tr></thead><tbody>${rows}</tbody></table></div>${r.kind==='story'?'</details>':''}
    <div class="result-actions">${r.retryable?'<button class="primary" data-result="retry">Retry encounter <span>↻</span></button>':`<button class="primary" data-result="again">${r.kind === 'story' ? r.outcome === 'clear' ? 'Play story again' : 'Start a new run' : 'Fight again'} <span>↻</span></button><button data-result="fighters">Change fighter</button>`}<button data-result="menu">Menu</button></div>
  </div>`;
}
