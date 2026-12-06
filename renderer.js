const $ = id => document.getElementById(id);
const api = window.api;
const state = { mode: 'offline', username: '', version: '', ram: 3, mods: true };
let busy = false;

function log(t) {
  const box = $('log');
  box.textContent += t + '\n';
  if (box.textContent.length > 60000) box.textContent = box.textContent.slice(-40000);
  box.scrollTop = box.scrollHeight;
}

function setMode(mode) {
  state.mode = mode;
  $('modeOffline').classList.toggle('on', mode === 'offline');
  $('modeMs').classList.toggle('on', mode === 'microsoft');
  $('nameRow').style.display = mode === 'offline' ? '' : 'none';
}

function setBusy(b) {
  busy = b;
  $('play').disabled = b;
  $('play').textContent = b ? 'Hazırlanıyor' : 'Oyna';
}

function setProgress(label, pct) {
  $('progressLabel').textContent = label;
  const fill = $('fill');
  if (pct == null) { fill.classList.add('wait'); fill.style.width = ''; }
  else { fill.classList.remove('wait'); fill.style.width = Math.round(Math.min(1, pct) * 100) + '%'; }
}

function save() { api.save({ mode: state.mode, username: state.username, version: state.version, ram: state.ram, mods: state.mods }); }

async function refreshStatus() {
  $('statusText').textContent = 'Sunucu durumu kontrol ediliyor';
  $('dot').className = 'dot';
  const s = await api.status();
  if (s.online === null) {
    $('statusText').textContent = 'Sunucu durumu alınamadı';
  } else if (s.online) {
    $('dot').className = 'dot on';
    $('statusText').textContent = `Sunucu açık, ${s.players}/${s.max} oyuncu`;
  } else {
    $('dot').className = 'dot off';
    $('statusText').textContent = 'Sunucu kapalı. Aternos panelinden başlat.';
  }
}

async function boot() {
  const { server, settings, versions } = await api.init();
  document.querySelector('.sub').textContent = `${server.host}`;

  const sel = $('version');
  versions.forEach(v => { const o = document.createElement('option'); o.value = v; o.textContent = v; sel.appendChild(o); });
  if (!versions.includes(settings.version)) {
    const o = document.createElement('option'); o.value = settings.version; o.textContent = settings.version; sel.prepend(o);
  }
  sel.value = settings.version;
  $('ram').value = String(settings.ram);
  $('mods').checked = !!settings.mods;
  $('username').value = settings.username || '';
  Object.assign(state, settings);
  setMode(settings.mode);

  $('modeOffline').onclick = () => { setMode('offline'); save(); };
  $('modeMs').onclick = () => { setMode('microsoft'); save(); };
  $('username').oninput = e => { state.username = e.target.value.trim(); $('hint').textContent = ''; };
  $('username').onchange = save;
  $('version').onchange = e => { state.version = e.target.value; save(); };
  $('ram').onchange = e => { state.ram = Number(e.target.value); save(); };
  $('mods').onchange = e => { state.mods = e.target.checked; save(); };
  $('folder').onclick = () => api.openFolder();
  $('refresh').onclick = refreshStatus;

  $('play').onclick = () => {
    if (busy) return;
    if (state.mode === 'offline' && !/^[A-Za-z0-9_]{3,16}$/.test(state.username)) {
      $('hint').textContent = 'Ad 3-16 karakter olmalı: harf, rakam veya alt çizgi.';
      $('username').focus();
      return;
    }
    $('hint').textContent = '';
    $('log').textContent = '';
    setBusy(true);
    setProgress('Başlıyor', null);
    api.launch({ mode: state.mode, username: state.username, version: state.version, ram: state.ram, mods: state.mods });
  };

  api.on('log', log);
  api.on('progress', p => setProgress(p.label, p.pct));
  api.on('state', s => {
    if (s.state === 'playing') { setProgress('Oyun açık', 1); $('play').textContent = 'Oyun açık'; }
    if (s.state === 'idle') { setBusy(false); setProgress('Hazır', 0); if (s.code) log(`Oyun ${s.code} koduyla kapandı.`); }
    if (s.state === 'error') { setBusy(false); setProgress('Hata', 0); $('hint').textContent = s.message; log('HATA: ' + s.message); }
  });

  refreshStatus();
  setInterval(refreshStatus, 60000);
}

boot();
