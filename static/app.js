(function () {
  'use strict';

  const GAMES = [
  'Catan', 'Wingspan', 'Codenames', 'Azul', 'Ticket to Ride', 'Cascadia', 'Root', 'Splendor',
  'Dixit', 'Wavelength', 'Everdell', 'The Crew', 'Gloomhaven', 'Pandemic', 'Spirit Island', 'Heat',
  'Exploding Kittens', 'Just One', 'Coup', 'Chess', 'Uno', 'Patchwork', 'Sky Team', 'Betrayal',
  'Carcassonne', 'Monopoly'
];
  const HANDS = [
    { rank: 'A', title: 'The Host', line: 'You set the table. You can still lose it.' },
    { rank: 'K', title: 'The Teacher', line: 'Explain the rules. Then use them.' },
    { rank: 'Q', title: 'The Bribe', line: 'Snacks buy one forgiven betrayal. Spend it.' },
    { rank: 'J', title: 'The Block', line: 'End someone’s route. Make it personal.' },
    { rank: '10', title: 'The Quote', line: 'They will repeat you. Say something worth it.' },
    { rank: '♠', title: 'The House', line: 'The night is yours. Don’t be polite about it.' }
  ];

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  $('#yr').textContent = new Date().getFullYear();

  /* game chips */
  const chipBox = $('#gameChips');
  GAMES.forEach(function (g) {
    const l = document.createElement('label');
    const i = document.createElement('input');
    const sp = document.createElement('span');
    i.type = 'checkbox'; i.name = 'fav_games'; i.value = g;
    sp.textContent = g;
    l.append(i, sp);
    chipBox.appendChild(l);
  });

  /* the bad hand */
  const die = $('#die'), dieMsg = $('#dieMsg');
  const handRank = $('#handRank'), fateQ = $('#fateQ');
  let rolling = false;
  function showHand(n) {
    handRank.textContent = HANDS[n].rank;
    fateQ.textContent = HANDS[n].title;
  }
  function roll() {
    if (rolling) return;
    rolling = true;
    die.classList.remove('dealt');
    die.classList.add('dealing');
    const t = setInterval(function () { showHand(Math.floor(Math.random() * HANDS.length)); }, 80);
    setTimeout(function () {
      clearInterval(t);
      const n = Math.floor(Math.random() * HANDS.length);
      showHand(n);
      dieMsg.textContent = HANDS[n].line;
      die.classList.remove('dealing');
      die.classList.add('dealt');
      rolling = false;
      if (n === 5) burst();
    }, 900);
  }
  die.addEventListener('click', roll);
  $$('.roll-trigger').forEach(function (el) { el.addEventListener('click', roll); });

  function sheetUrl() {
    return (window.BAD_SPORT && window.BAD_SPORT.sheetUrl || '').trim();
  }

  /* live player count — row count from the Google Sheet */
  function loadCount(n) {
    const el = $('#playerCount');
    if (!el) return;
    if (typeof n === 'number') { el.textContent = n; return; }
    const url = sheetUrl();
    if (!url) { el.textContent = '—'; return; }
    fetch(url).then(function (r) { return r.text(); })
      .then(function (t) {
        const d = JSON.parse(t);
        el.textContent = typeof d.players === 'number' ? d.players : '—';
      })
      .catch(function () { el.textContent = '—'; });
  }
  loadCount();

  /* confetti */
  const canvas = $('#confetti'), ctx = canvas.getContext('2d');
  let parts = [], raf = null;
  function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
  addEventListener('resize', resize); resize();
  function burst() {
    const colors = ['#ff8530', '#f2eddc', '#ffffff', '#204d39', '#d5dece'];
    for (let i = 0; i < 160; i++) {
      parts.push({
        x: innerWidth / 2, y: innerHeight / 2.5,
        vx: (Math.random() - .5) * 18, vy: Math.random() * -16 - 4,
        s: 5 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * .4,
        c: colors[Math.floor(Math.random() * colors.length)], life: 140 + Math.random() * 60
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    parts = parts.filter(function (p) { return p.life > 0 && p.y < canvas.height + 20; });
    parts.forEach(function (p) {
      p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life--;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6); ctx.restore();
    });
    raf = parts.length ? requestAnimationFrame(tick) : null;
    if (!raf) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  /* form */
  const form = $('#regForm'), msg = $('#formMsg'), btn = $('#submitBtn');
  const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

  function setErr(name, text) {
    const el = $('.err[data-for="' + name + '"]');
    if (el) el.textContent = text || '';
    const inp = form.elements[name];
    if (inp && inp.classList) inp.classList.toggle('bad', !!text);
  }
  function clearErrs() { $$('.err').forEach(function (e) { e.textContent = ''; }); $$('input.bad').forEach(function (i) { i.classList.remove('bad'); }); }

  function collect() {
    const f = form.elements;
    return {
      gamertag: f.gamertag.value.trim(),
      full_name: f.full_name.value.trim(),
      email: f.email.value.trim(),
      city: f.city.value.trim(),
      company: f.company.value.trim(),
      linkedin: f.linkedin.value.trim(),
      instagram: f.instagram.value.trim(),
      player_type: (form.querySelector('input[name="player_type"]:checked') || {}).value || '',
      experience: (form.querySelector('input[name="experience"]:checked') || {}).value || '',
      fav_games: $$('input[name="fav_games"]:checked', form).map(function (i) { return i.value; }),
      game_night: f.game_night.checked
    };
  }

  function validate(d) {
    const e = {};
    if (!/^[A-Za-z0-9_.\-]{3,20}$/.test(d.gamertag)) e.gamertag = '3-20 chars: letters, numbers, _ . - only.';
    if (d.full_name.length < 2) e.full_name = 'Tell us your name.';
    if (!EMAIL.test(d.email)) e.email = 'That email looks off.';
    if (d.company.length < 2 || d.company.length > 80) e.company = 'Tell us where you work.';
    if (!/^(https?:\/\/)?(www\.)?linkedin\.com\/(in|company)\/[A-Za-z0-9_\-%]+\/?$/i.test(d.linkedin)) {
      e.linkedin = 'Use a profile link, like linkedin.com/in/yourname.';
    }
    if (d.instagram && !/^(@[A-Za-z0-9._]{1,30}|(https?:\/\/)?(www\.)?instagram\.com\/[A-Za-z0-9._]{1,30}\/?)$/i.test(d.instagram)) {
      e.instagram = 'Use @handle or an Instagram link.';
    }
    if (!d.player_type) e.player_type = 'Pick your player type.';
    if (!d.experience) e.experience = 'Pick your experience level.';
    return e;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    clearErrs(); msg.textContent = ''; msg.className = 'form-msg';
    const data = collect();
    const errs = validate(data);
    const keys = Object.keys(errs);
    if (keys.length) {
      keys.forEach(function (k) { setErr(k, errs[k]); });
      msg.textContent = 'Fix the red bits and try again.'; msg.classList.add('bad');
      const first = form.elements[keys[0]];
      if (first && first.focus && !first.length) first.focus();
      return;
    }
    const url = sheetUrl();
    if (!url) {
      msg.textContent = 'The signup sheet is not connected yet. Paste the script URL into static/config.js.';
      msg.classList.add('bad');
      return;
    }
    btn.disabled = true; btn.textContent = 'Sending your request...';
    fetch(url, { method: 'POST', body: JSON.stringify(data) })
      .then(function (r) { return r.text(); })
      .then(function (t) {
        const j = JSON.parse(t);
        if (!j || !j.ok) {
          const er = (j && j.errors) || {};
          Object.keys(er).forEach(function (k) { setErr(k, er[k]); });
          msg.textContent = er.form || 'Could not register. Check the details.';
          msg.classList.add('bad');
          return;
        }
        showSuccess(j, data);
      })
      .catch(function () { msg.textContent = 'The sheet did not answer. Try again.'; msg.classList.add('bad'); })
      .finally(function () { btn.disabled = false; btn.textContent = 'Request a seat'; });
  });

  function showSuccess(res, data) {
    $('#pcNum').textContent = '#' + String(res.player_number).padStart(4, '0');
    $('#pcTag').textContent = '@' + res.gamertag;               // textContent: safe from injection
    $('#pcType').textContent = data.player_type.replace('-', ' ') + ' • ' + data.experience.replace('-', ' ') + ' · ' + data.company;
    form.closest('.join').hidden = true;
    const s = $('#success'); s.hidden = false;
    s.scrollIntoView({ behavior: 'smooth', block: 'center' });
    loadCount(res.player_number);
    burst(); setTimeout(burst, 500);
  }
})();
