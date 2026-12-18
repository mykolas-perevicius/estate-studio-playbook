const glyphs={
 playback:'M3 5H21V19H3Z M10 9L15 12L10 15Z',sun:'M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12ZM12 2V4M12 20V22M2 12H4M20 12H22M5 5L6.4 6.4M17.6 17.6L19 19M5 19L6.4 17.6M17.6 6.4L19 5',
 moon:'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z',
 walk:'M11 6a2 2 0 1 1 .1 0 M5 14l2-4 4-2 3 4 4 1 M11 9l-1 5 4 3 1 5 M10 14l-2 5-4 2',
 stack:'M12 3L22 8 12 13 2 8Z M2 12L12 17 22 12 M2 16L12 21 22 16',
 play:'M7 4L20 12 7 20Z', pause:'M8 5V19M16 5V19', full:'M4 9V4H9 M15 4H20V9M20 15V20H15M9 20H4V15',
 next:'M9 5l7 7-7 7',previous:'M15 5l-7 7 7 7', x:'M6 6l12 12M18 6L6 18',house:'M3 10l9-7 9 7v11h-7v-7h-4v7H3Z',
 up:'M8 10l4-7q2-1 2 2v4h5a2 2 0 0 1 2 2.5l-1.8 7a3 3 0 0 1-3 2H8Z M3 10h5v10H3Z',
 down:'M8 14l4 7q2 1 2-2v-4h5a2 2 0 0 0 2-2.5l-1.8-7a3 3 0 0 0-3-2H8Z M3 14h5V4H3Z',
 undo:'M3 10h12a6 6 0 0 1 0 12h-5M9 4l-6 6 6 6',star:'M12 2l3.05 6.3L22 9.4l-5 4.9 1.15 6.95L12 18l-6.15 3.25L7 14.3l-5-4.9 6.95-1.1Z',
 chair:'M5 11V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v5 M5 20v2M19 20v2M6.5 14v-2a2.2 2.2 0 1 0-4.4 0v5a2 2 0 0 0 2 2h15.8a2 2 0 0 0 2-2v-5a2.2 2.2 0 1 0-4.4 0v2Z',
 map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
 help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM9 9a3 3 0 0 1 6 0c0 2.4-3 2.2-3 4.8M12 17v.1',
 more:'M5 12h.1m6.9 0h.1m6.9 0h.1',clock:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM12 6v6l4 2',
 heart:'M12 21 3.6 13C-2 7 6 0 12 6c6-6 14 1 8.4 7Z',
 upload:'M12 15V3M7 8l5-5 5 5M4 15v5h16v-5',
 lines:'M3 6h18M3 12h14M3 18h8',browse:'M3 5h18v14H3ZM3 9h18M6 7h.1M9 7h.1'
};
export function icon(key){
 const n=document.createElement('i');
 const stroke=key==='more'?3.3:key==='pause'?3:1.7;
 n.innerHTML='<svg viewBox="0 0 24 24" fill="'+(key==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+stroke+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyphs[key]+'"/></svg>';
 return n;
}
export function setIcons(){for(const item of document.querySelectorAll('[data-icon]'))item.replaceWith(icon(item.dataset.icon));}
