// Icons. The first group is copied from WebABP; the rest is drawn in the same style.

const ICONS = {
  'visualisation': `<path d="M2.5 12 C 5 7.5 8.5 5.5 12 5.5 C 15.5 5.5 19 7.5 21.5 12 C 19 16.5 15.5 18.5 12 18.5 C 8.5 18.5 5 16.5 2.5 12 Z"/><circle cx="12" cy="12" r="2.8"/><circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none"/>`,
  'analysis': `<polyline points="3 4 3 21 21 21"/><polyline points="5.5 16 9.5 11 13.5 13.5 19 6.5"/><circle cx="5.5" cy="16" r="1.2" fill="currentColor" stroke="none"/><circle cx="9.5" cy="11" r="1.2" fill="currentColor" stroke="none"/><circle cx="13.5" cy="13.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="19" cy="6.5" r="1.2" fill="currentColor" stroke="none"/>`,
  'parameters': `<line x1="3" y1="6" x2="21" y2="6"/><circle cx="9" cy="6" r="2"/><line x1="3" y1="12" x2="21" y2="12"/><circle cx="16" cy="12" r="2"/><line x1="3" y1="18" x2="21" y2="18"/><circle cx="7" cy="18" r="2"/>`,
  'export': `<polyline points="3 14 3 20 21 20 21 14"/><line x1="12" y1="3" x2="12" y2="14"/><polyline points="7.5 9.5 12 14 16.5 9.5"/>`,
  'notes': `<path d="M6 3 H 15 L 19 7 V 21 H 6 Z"/><polyline points="15 3 15 7 19 7"/><line x1="9" y1="12" x2="14" y2="12"/><line x1="9" y1="15.5" x2="13" y2="15.5"/><path d="M9.4 18.8 C 9.4 17 10.4 16.4 11.4 16.4 C 12.4 16.4 13.4 17 13.4 18.8 L 13.4 19 L 14.4 19 M 9.4 19 L 8.4 19"/>`,
  'credits': `<circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16.5"/><circle cx="12" cy="8" r="0.6" fill="currentColor" stroke="none"/>`,
  'run': `<polygon points="7 4 20 12 7 20"/>`,
  'pause': `<rect x="6.5" y="4.5" width="3.5" height="15" rx="0.5"/><rect x="14" y="4.5" width="3.5" height="15" rx="0.5"/>`,
  'reset': `<path d="M20 12 A 8 8 0 1 1 6.5 6.4"/><polyline points="4 3 6.5 6.4 10 5.5"/>`,
  'snapshot': `<path d="M3 7 H 7.5 L 9 4.5 H 15 L 16.5 7 H 21 V 19 H 3 Z"/><circle cx="12" cy="13" r="3.5"/><line x1="12" y1="10" x2="12" y2="15.5"/><polyline points="10 13.5 12 15.5 14 13.5"/>`,
  'theme-dark': `<path d="M20.5 14.5 A 8.5 8.5 0 1 1 9.5 3.5 A 7 7 0 0 0 20.5 14.5 Z"/>`,
  'theme-light': `<circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4.5"/><line x1="12" y1="19.5" x2="12" y2="22"/><line x1="2" y1="12" x2="4.5" y2="12"/><line x1="19.5" y1="12" x2="22" y2="12"/><line x1="4.93" y1="4.93" x2="6.7" y2="6.7"/><line x1="17.3" y1="17.3" x2="19.07" y2="19.07"/><line x1="4.93" y1="19.07" x2="6.7" y2="17.3"/><line x1="17.3" y1="6.7" x2="19.07" y2="4.93"/>`,
  'collapse': `<rect x="3" y="4" width="18" height="16" rx="1.5"/><line x1="9" y1="4" x2="9" y2="20"/><polyline points="16 9 13 12 16 15"/>`,
  'expand': `<rect x="3" y="4" width="18" height="16" rx="1.5"/><line x1="9" y1="4" x2="9" y2="20"/><polyline points="13 9 16 12 13 15"/>`,

  // WebVM and WebSAMoS
  'look': `<path d="M6 3.5 L18.5 12.5 L12.6 13.6 L15.8 19.8 L13 21.2 L9.9 15 L6 19 Z"/>`,
  'step': `<polygon points="5 4 15 12 5 20"/><line x1="19" y1="4.5" x2="19" y2="19.5"/>`,
  'recenter': `<polyline points="3 8 3 3 8 3"/><polyline points="16 3 21 3 21 8"/><polyline points="21 16 21 21 16 21"/><polyline points="8 21 3 21 3 16"/><circle cx="12" cy="12" r="2"/>`,
  'turn': `<ellipse cx="12" cy="12" rx="9" ry="3.6"/><path d="M12 3 C 16 5.5 16 18.5 12 21"/><polyline points="14.6 18.2 12 21 9.8 18.4"/>`,
  'move': `<line x1="12" y1="3" x2="12" y2="21"/><line x1="3" y1="12" x2="21" y2="12"/><polyline points="9.5 5.5 12 3 14.5 5.5"/><polyline points="9.5 18.5 12 21 14.5 18.5"/><polyline points="5.5 9.5 3 12 5.5 14.5"/><polyline points="18.5 9.5 21 12 18.5 14.5"/>`,

  // WebThomson
  'undo': `<path d="M8.5 5 L4 9.5 L8.5 14"/><path d="M4 9.5 H14.5 A 5 5 0 0 1 14.5 19.5 H9"/>`,
  'eye': `<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/>`,

  // WebDG
  'surface': `<path d="M2.5 14 C 6 9 9 9.5 12 11.5 C 15 13.5 18 13 21.5 8.5"/><path d="M5.5 19.5 C 9 14.5 11 15 13.5 16.5 C 16 18 18.5 17.5 21.5 14"/><path d="M2.5 14 L5.5 19.5 M12 11.5 L13.5 16.5 M21.5 8.5 V14 M7 10.4 L9.4 15.6 M17 12.3 L18 17.2" stroke-width="1.2"/>`,
  'curve': `<path d="M3 18 C 5 6 10 4 11 9 C 12 14 7 16 7.5 11 C 8 6 15 3 21 6"/><circle cx="21" cy="6" r="1.3" fill="currentColor"/>`,
  'point': `<path d="M3 16.5 L9 11.5 H21 L15 16.5 Z"/><line x1="12" y1="14" x2="12" y2="4"/><polyline points="10 6 12 3.6 14 6"/><circle cx="12" cy="14" r="1.5" fill="currentColor"/>`,
  'path': `<path d="M3 17 C 7 8 11 8 13 12 C 15 16 18 15 21 7"/><circle cx="3.6" cy="16.4" r="1.7" fill="currentColor"/><polyline points="17.6 8 21 6.6 22 10.2"/>`,
  'frames': `<path d="M8 16 V5 M8 16 H19 M8 16 L3 20.5"/><polyline points="6.2 7 8 4.6 9.8 7"/><polyline points="17 14.2 19.4 16 17 17.8"/><polyline points="3.2 17.6 2.8 20.8 6 20.4"/>`,
  'aim': `<circle cx="6" cy="18" r="2" fill="currentColor"/><path d="M7.5 16.5 L19.5 4.5"/><polyline points="13.5 4.5 19.5 4.5 19.5 10.5"/>`,
  'vector': `<path d="M4 20 V8 M10.5 20 L13 9 M16 20 L21 11"/><polyline points="2.3 10.2 4 7.6 5.8 10.2"/><polyline points="10.7 10.7 13.3 8.2 14.2 11.7"/><polyline points="17.9 11.9 21.4 10.3 21.4 14.1"/>`,
  'pencil': `<path d="M4 20 L5 15.5 L16.5 4 L20 7.5 L8.5 19 Z"/><line x1="14" y1="6.5" x2="17.5" y2="10"/>`,
  'triangle': `<path d="M4 18.5 C 7 13 9 9 11.5 4.5 C 16 8 19 12 20.5 17.5 C 15 20 9 20.5 4 18.5 Z"/><circle cx="4" cy="18.5" r="1.5" fill="currentColor"/><circle cx="11.5" cy="4.5" r="1.5" fill="currentColor"/><circle cx="20.5" cy="17.5" r="1.5" fill="currentColor"/>`,
  'connect': `<circle cx="4.5" cy="17" r="1.8" fill="currentColor"/><circle cx="19.5" cy="8" r="1.8" fill="currentColor"/><path d="M6 15.8 C 9 9.5 14 6.5 18 7.4"/>`,
};

export function icon(name, size = 20) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}
