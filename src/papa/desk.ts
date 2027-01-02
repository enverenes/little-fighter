/** What the desktop (Steam) app hands to the page, see desktop/preload.cjs. In a browser there is none. */
export interface Desk {
  quit(): void;
  /** Turns the full screen on or off. */
  full(): void;
  /** The saved game, kept in a file of its own. */
  read(): string | null; write(save: string): void;
}
export const desk = (globalThis as { kessaiDesktop?: Desk }).kessaiDesktop;
