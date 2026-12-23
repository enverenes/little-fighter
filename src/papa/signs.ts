// Every sign the story mode shows in place of a word. Thin lines on a field of 24 by 24.
export const SIGNS = {
  attack: '<path d="M5 19 17.5 6.5 20 4l-1 4L7 21zM4 15l5 5"/>',
  jump: '<path d="M12 20V6M6 12l6-7 6 7"/>',
  guard: '<path d="M12 3l7 3v6c0 5-3.4 8-7 9-3.6-1-7-4-7-9V6z"/>',
  rage: '<path d="M12 3c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 1.6 1 2.4 2 3 4 .9-2 .7-5 0-8z"/>',
  bell: '<path d="M12 3v2M5 18h14l-2-3v-4a5 5 0 0 0-10 0v4zM10.5 21h3"/>',
  play: '<path class="full" d="M8 4.5 19 12 8 19.5z"/>',
  again: '<path d="M19 12a7 7 0 1 1-2.2-5.1M19 3.5V8h-4.5"/>',
  house: '<path d="M3.5 11.5 12 4l8.5 7.5M6 9.8V20h12V9.8M10 20v-5.5h4V20"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="6"/>',
  back: '<path d="M20 12H5M11 5.5 4.5 12l6.5 6.5"/>',
  door: '<path d="M13 4H5v16h8M10 12h10M16.5 8l4 4-4 4"/>',
  lock: '<path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2"/>',
  music: '<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  voice: '<path d="M11 21v-3.5H8.5a2 2 0 0 1-2-2V13L4.5 12.3 6.5 9a5.5 5.5 0 0 1 5.5-5.5M15 9.5a4 4 0 0 1 0 5M17.5 7a7.5 7.5 0 0 1 0 10"/>',
  fx: '<path d="M12 2.5l1.6 6 5.6-2.9-2.9 5.6 5.7 1.6-5.7 1.5 2.9 5.6-5.6-2.9-1.6 5.5-1.6-5.5-5.6 2.9 2.9-5.6L2 12.8l5.7-1.6L4.8 5.6l5.6 2.9z"/>',
  shake: '<path d="M8 5h8v14H8zM4.5 8v8M1.8 10v4M19.5 8v8M22.2 10v4"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  pad: '<path d="M7.5 7h9c3 0 5 4 5 8 0 2.5-2.7 3-4 1l-1.5-2h-8L6.5 16c-1.3 2-4 1.5-4-1 0-4 2-8 5-8zM7 11h3M8.5 9.5v3"/><path d="M15.5 10v.01M17.5 12v.01"/>',
  hand: '<path d="M6.5 13V7.5a1.3 1.3 0 0 1 2.6 0V11M9.1 11V4.8a1.3 1.3 0 0 1 2.7 0V11M11.8 11V5.3a1.3 1.3 0 0 1 2.7 0V11.5M14.5 11.5V7.5a1.3 1.3 0 0 1 2.6 0V15c0 3.5-2 6-5.3 6-3 0-4.3-1.5-5.5-4L4 13.2c-.5-1.3 1-2.2 2-1.1z"/>',
  line: '<path d="M3 17.5 21 6.5M6 7.5h4M14.5 17h4M8 4.5h1.5M15 20h1.5"/>',
  shade: '<path d="M12 9.5a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4zM5 20.5c0-6.5 2.5-9.5 7-9.5s7 3 7 9.5M12 16.5a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zM9.8 20.5c0-2 .8-3 2.2-3s2.2 1 2.2 3"/>',
  pause: '<path d="M8.5 5v14M15.5 5v14"/>',
  skip: '<path d="M5 5l8 7-8 7zM13 5l8 7-8 7z"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>', right: '<path d="M5 12h14M13 6l6 6-6 6"/>', down: '<path d="M12 4v14M6 12l6 7 6-7"/>',
} as const;
export type Sign = keyof typeof SIGNS;
export const sign = (n: Sign) => `<svg viewBox="0 0 24 24">${SIGNS[n]}</svg>`;
