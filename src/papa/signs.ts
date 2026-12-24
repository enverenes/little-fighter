// Every sign the story mode shows in place of a word, by the name it has in the sheet of the interface (art/ui.webp).
export const SIGNS = {
  attack: 'i_sword', jump: 'i_leap', guard: 'i_shield', rage: 'i_rage', bell: 'i_bell', chain: 'i_chain', ember: 'i_flame', storm: 'i_bolt', sword: 'i_blade', shard: 'i_shard', quill: 'i_quill', anchor: 'i_anchor', hand: 'i_shake', line: 'i_line', shade: 'i_shade',
  play: 'i_play', again: 'i_again', house: 'i_house', gear: 'i_gear', back: 'i_back', door: 'i_door', lock: 'i_lock', map: 'i_map', music: 'i_music', voice: 'i_voice', fx: 'i_sound', shake: 'i_flash', full: 'i_full', board: 'i_board', pad: 'i_gamepad', pause: 'i_pause', skip: 'i_play', yes: 'i_yes', no: 'i_no',
  left: 'i_left', right: 'i_right', down: 'i_down', up: 'i_up', then: 'i_then', swap: 'i_swap', palm: 'i_hand', spiral: 'i_spiral', key: 'i_key', boat: 'i_boat', lamp: 'i_toylamp',
  // the run (run.ts): why something happens, and what
  skull: 'i_skull', four: 'i_four', drop: 'i_drop', turned: 'i_turned', roll: 'i_roll', heart: 'i_heart', feathers: 'i_quill', hide: 'i_hide', wing: 'i_wing', breath: 'i_breath', third: 'i_third', ship: 'i_boat', scar: 'i_scar',
} as const;
export type Sign = keyof typeof SIGNS;
/** A sign for the page around the picture, `times` as large as it was drawn. */
export const sign = (n: Sign, times = 1.5) => `<i class="px ${SIGNS[n]}" style="--t:${times}"></i>`;

/** Pieces of iron the page is built of: each becomes a picture of its own that can be stretched between its corners. */
const IRON = ['plate', 'plate1', 'slot', 'slot1', 'box', 'box1', 'round', 'pad'] as const;
/** Tells the page where everything lies in the sheet. Until then it shows nothing. */
export function dress(root: HTMLElement, sheet: HTMLImageElement, boxes: Record<string, readonly number[]>) {
  const s = document.createElement('style'), W = sheet.naturalWidth, H = sheet.naturalHeight, to = (n: number) => `calc(${n}*var(--t)*var(--u))`;
  s.append(`.px{background-image:url("${sheet.src}");background-size:${to(W)} ${to(H)}}` + Object.entries(boxes).filter(([n]) => n.startsWith('i_')).map(([n, b]) => `.px.${n}{width:${to(b[2])};height:${to(b[3])};background-position:${to(-b[0])} ${to(-b[1])}}`).join(''));
  document.head.append(s); for (const n of IRON) { const b = boxes[n], c = document.createElement('canvas'); c.width = b[2]; c.height = b[3]; c.getContext('2d')!.drawImage(sheet, b[0], b[1], b[2], b[3], 0, 0, b[2], b[3]); root.style.setProperty('--' + n, `url("${c.toDataURL()}")`); }
}
