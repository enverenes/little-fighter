// His drawings and how a move is told with them. Every drawing comes from a film: the letters say from which one, the number which one of that film it is.
import type { Move, Step } from './moves';

/** 'C9-11 E2-14/2': three of C one after the other, then every second one of E from 2 to 14. 'Ch9-5' goes back. */
export const cels = (list: string): string[] => list.split(' ').flatMap(word => {
  const m = /^([A-Z][a-z]?)(\d+)(?:-(\d+)(?:\/(\d+))?)?$/.exec(word); if (!m) throw new Error('no such drawings: ' + word);
  const from = +m[2], to = +(m[3] ?? from), by = +(m[4] ?? 1), way = to < from ? -1 : 1; return Array.from({ length: Math.floor((to - from) * way / by) + 1 }, (_, i) => m[1] + (from + i * by * way));
});
/** A move told beat by beat: how long each one lasts, which drawings it has, and what it does. The rules see the beat, the eye sees every drawing: a blow lasts as long, comes as far and lands on the same tick however many there are. */
export const beats = (...list: (readonly [ticks: number, pics: string, more?: Omit<Partial<Step>, 'pic' | 'ticks'>])[]): Step[] => list.flatMap(([ticks, pics, { cue, shake, act, move, ...rest } = {}], beat) => {
  const l = cels(pics), at = (i: number) => Math.round(ticks * i / l.length);
  return l.map((pic, i) => ({ pic, ticks: at(i + 1) - at(i), beat, ...rest, ...(move ? { move: move * (at(i + 1) - at(i)) / ticks } : {}), ...(!i && cue ? { cue } : {}), ...(!i && shake ? { shake } : {}), ...(!i && act ? { act } : {}) }));
});
/** The same drawings again and again, each so many ticks. */
export const round = (pics: string, ticks: number, extra: Record<number, Partial<Step>> = {}): Step[] => cels(pics).map((pic, i) => ({ pic, ticks, ...extra[i] }));
/** How he stands and breathes: upright, the sword low beside him. With every breath his cloak stirs. */
export const BREATHES: readonly Step[] = cels('Su55-63 Su62-56').map((pic, i) => ({ pic, ticks: i % 8 ? 8 : 14, ...(i % 8 ? {} : { cue: ['cloth'] }) }));
/** Nothing can touch him as long as this lasts. */
export const safe = (steps: Step[]): Step[] => steps.map(s => ({ ...s, safe: true }));
/** A loop whose drawings go to the end and back again. */
export const swings = (pics: string, ticks: number, cue: string, more: Partial<Move> = {}, each: Partial<Step> = {}): Move => { const l = cels(pics), all = [...l, ...l.slice(1, -1).reverse()]; return { loop: true, ...more, steps: all.map((pic, i) => ({ pic, ticks, ...each, ...(i ? {} : { cue: [cue] }) })) }; };
