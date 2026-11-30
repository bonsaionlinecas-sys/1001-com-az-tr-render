'use strict';
const dialog = document.querySelector('dialog');
if (typeof dialog.showModal === 'function') {
  document.addEventListener('click', event => {
    const play = event.target.closest('a[data-player]');
    if (!play || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    document.querySelector('#game-title').textContent = play.dataset.title;
    document.querySelector('#open-direct').href = play.href;
    const frame = document.createElement('iframe');
    frame.title = play.dataset.title;
    frame.allow = 'fullscreen; gamepad; autoplay';
    frame.allowFullscreen = true;
    frame.src = play.href;
    document.querySelector('#frame').replaceChildren(frame);
    dialog.showModal();
  });
  document.querySelector('#dismiss').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => document.querySelector('#frame').replaceChildren());
}
const search = document.querySelector('#search');
if (search) {
  const catalogue = document.querySelector('.catalog');
  const fold = value => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i').trim();
  search.addEventListener('input', () => {
    const terms = fold(search.value).split(/\s+/);
    let count = 0;
    for (const item of catalogue.children) {
      const name = fold(item.textContent);
      item.hidden = !terms.every(word => name.includes(word));
      if (!item.hidden) count++;
    }
    document.querySelector('#count').textContent = count+' '+(count===1 && document.documentElement.lang==='en'?'game':catalogue.dataset.word);
    document.querySelector('#no-results').hidden = count !== 0;
  });
}
const form = document.querySelector('#log');
if (form) {
  const store = '1001-oyun-render-motor-club.v1';
  const area = document.querySelector('#records');
  const [empty, remove, gap, invalid, saved, noStorage] = JSON.parse(area.dataset.labels);
  const message = document.querySelector('#feedback');
  const games = new Set([...form.elements.game.options].map(option => option.value));
  const good = row => row && games.has(row.game) && typeof row.course === 'string' && row.course.trim().length > 0 && row.course.length <= 80 && Number.isInteger(row.ms) && row.ms > 0 && row.ms <= 59999999;
  let rows = [];
  try {const stored = JSON.parse(localStorage.getItem(store) || '[]'); if(Array.isArray(stored)) rows = stored.filter(good);} catch {message.textContent=noStorage;}
  const key = row => row.game+'\n'+row.course.trim().toLocaleLowerCase('tr');
  const clock = ms => Math.floor(ms / 60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');
  function persist() {
    try {localStorage.setItem(store, JSON.stringify(rows));} catch {message.textContent=noStorage;}
    draw();
  }
  function draw() {
    area.replaceChildren();
    if (!rows.length) { area.textContent=empty; return; }
    const best = new Map();
    rows.forEach(row => best.set(key(row), Math.min(best.get(key(row)) ?? Infinity, row.ms)));
    for(let i=rows.length-1; i>=0; i--){
      const row = rows[i], entry = document.createElement('div'), label=document.createElement('span'), button=document.createElement('button');
      entry.className='entry';
      label.textContent=row.game+' · '+row.course+' · '+clock(row.ms)+' · '+gap+' +'+((row.ms-best.get(key(row)))/1000).toFixed(3)+' s';
      button.type='button'; button.textContent=remove;
      button.addEventListener('click', () => {rows.splice(i,1); persist();});
      entry.append(label,button); area.append(entry);
    }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const time = /^(\d{1,3}):([0-5]\d)(?:[.,](\d{1,3}))?$/.exec(form.elements.time.value.trim());
    const ms = time ? (+time[1]*60 + +time[2])*1000 + Number((time[3] || '').padEnd(3, '0')) : 0;
    const row = {game:form.elements.game.value, course:form.elements.course.value.trim(), ms};
    if (!good(row)) {message.textContent=invalid;return;}
    rows.push(row); message.textContent=saved; form.elements.time.value=''; persist();
  });
  draw();
}
