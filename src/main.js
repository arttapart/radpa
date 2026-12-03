import '@fontsource/lalezar/arabic-400.css';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/900.css';
import './style.css';
import { morph } from './morph.js';
import { Session, savedSession, hostResumeData } from './session.js';
import { play, toggleMute, isMuted, unlock } from './sound.js';
import { confetti } from './confetti.js';
import { validateClue } from './fa.js';

// ---------- ثابت‌ها و کمکی‌ها ----------
const WEB_URL = 'https://arttapart.github.io/radpa/';
const ART = ['pomegranate', 'teapot', 'mooncat', 'sheep', 'dragon', 'saffron', 'owl', 'cactus', 'whale', 'ghost', 'robofox', 'hedgehog', 'camel', 'teafish', 'wizard', 'sun', 'pistachio', 'snail', 'octopus', 'egg'].map((k) => `img:${k}`);
const AVATARS = ART;
const TEAM = ['فیروزه', 'آجری'];
const tn = (t) => esc(session.state?.teamNames?.[t] || TEAM[t]);
const FA = '۰۱۲۳۴۵۶۷۸۹';
const fa = (n) => String(n).replace(/\d/g, (d) => FA[d]);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toLatinDigits = (s) => String(s).replace(/[۰-۹]/g, (d) => FA.indexOf(d)).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const lsGet = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const buzz = (p) => { try { navigator.vibrate?.(p); } catch {} };

const params = new URLSearchParams(location.search);
const ui = {
  name: lsGet('radpa.name', ''),
  avatar: ((v) => (ART.includes(v) ? v : ART[Math.floor(Math.random() * ART.length)]))(lsGet('radpa.avatar', '')),
  code: (params.get('room') || '').replace(/\D/g, '').slice(0, 4),
  error: '',
  busy: false,
  clue: '',
  guess: '',
  rules: false,
  avatarsOpen: false,
  teamEdit: null,
  teamName: '',
  toast: '',
};

const app = document.getElementById('app');
const session = new Session(() => render());
let lastPhaseKey = '';

// ---------- قطعه‌های رابط ----------
const icon = {
  back: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  share: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><path d="M12 3v13"/><path d="M7 8l5-5 5 5"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>',
  crown: '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  sound: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  mute: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>',
  bot: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4"/><circle cx="9" cy="14" r="1.2" fill="currentColor"/><circle cx="15" cy="14" r="1.2" fill="currentColor"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  edit: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  moon: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
};

const QUICK = 11;
const PEEK = '<img class="peek" src="./img/peek.webp" alt="چشم‌ها را ببند">';
const logo = (size = 'lg') => `
  <h1 class="logo logo-${size}" aria-label="تک‌سرنخ">
    <img class="logo-img light" src="./img/logo.webp" alt="تک‌سرنخ">
    <img class="logo-img dark" src="./img/logo-dark.webp" alt="" aria-hidden="true">
  </h1>`;

// پوسته: روشن پیش‌فرض است؛ تاریک فقط با انتخاب خود بازیکن
const isDark = () => document.documentElement.dataset.theme === 'dark';
function applyTheme(t) {
  document.documentElement.dataset.theme = t === 'dark' ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#0E1A26' : '#EEF4F3');
}
applyTheme(lsGet('radpa.theme', 'light'));
const themeBtn = () => `<button class="icon-btn" data-act="theme" aria-label="${isDark() ? 'حالت روشن' : 'حالت تاریک'}">${isDark() ? icon.sun : icon.moon}</button>`;
const muteBtn = () => `<button class="icon-btn" data-act="mute" aria-label="صدا">${isMuted() ? icon.mute : icon.sound}</button>`;

// آواتار: یا شکلک، یا تصویر اختصاصی با پیشوند img:
function avHtml(a) {
  const m = /^img:([a-z]+)$/.exec(a || '');
  return m ? `<img class="av-img" src="./av/${m[1]}.webp" alt="" draggable="false">` : esc(a || '🙂');
}
function avatarOf(p) { return `<span class="av">${avHtml(p?.avatar)}</span>`; }
function nameOf(id) { return esc(session.state?.players[id]?.name || '؟'); }

function timer(deadline, total) {
  if (!deadline) return '';
  return `<div class="timer" data-deadline="${deadline}" data-total="${total * 1000}">
    <div class="timer-bar"><span></span></div>
    <b class="timer-num">${fa(Math.max(0, Math.ceil((deadline - session.serverNow()) / 1000)))}</b>
  </div>`;
}

// ---------- صفحه‌ی خانه ----------
function viewHome() {
  const saved = savedSession();
  const hasCode = ui.code.length === 4;
  return `
  <section class="screen home" data-key="home">
    <header class="home-head">
      <div class="home-tools">${themeBtn()}</div>
      ${logo('lg')}
      <p class="tagline">یک کلمه بگو، سرنخ را برسان.</p>
    </header>

    <div class="card stack">
      <label class="field">
        <span>اسمت</span>
        <input id="name" data-model="name" maxlength="16" autocomplete="off" placeholder="مثلاً سارا" value="${esc(ui.name)}">
      </label>
      <div class="avatars" role="radiogroup" aria-label="نماد">
        ${quickAvatars().map((a) => `<button class="avatar ${a === ui.avatar ? 'on' : ''}" data-act="avatar" data-v="${a}" aria-label="آواتار">${avHtml(a)}</button>`).join('')}
        <button class="avatar more" data-act="avatars" aria-label="همه‌ی آواتارها">${icon.plus}</button>
      </div>
    </div>

    ${saved ? `<button class="card resume" data-act="resume">
        <span>بازگشت به اتاق <b class="digits">${fa(saved.code)}</b></span>${icon.back}
      </button>` : ''}

    <div class="card stack join-card ${hasCode ? 'ready' : ''}">
      <h3 class="join-title">ورود به اتاق دوستان</h3>
      <input id="code" class="code-input digits" data-model="code" inputmode="numeric" maxlength="4" placeholder="کد ۴ رقمی اتاق" value="${esc(fa(ui.code))}">
      <button class="btn primary big warm" data-act="join" ${ui.busy || !hasCode ? 'disabled' : ''}>ورود به اتاق</button>
    </div>

    <div class="or"><span>یا اگر میزبانی</span></div>

    <button class="btn ${hasCode ? 'ghost' : 'primary'} big" data-act="create" ${ui.busy ? 'disabled' : ''}>ساختن اتاق جدید</button>

    ${ui.error ? `<p class="error shake" data-key="err-${esc(ui.error)}">${esc(ui.error)}</p>` : ''}
    ${ui.busy ? `<p class="muted center pulse">در حال اتصال…</p>` : ''}

    <button class="link" data-act="rules">راهنمای بازی</button>
  </section>`;
}

function viewRules() {
  return `
  <div class="overlay" data-act="rules-close" data-key="rules">
    <div class="sheet guide" data-stop>
      <h2>راهنمای بازی</h2>
      <p class="guide-lead">دو تیم رقابت می‌کنند. هم‌تیمی‌ها با سرنخ‌های <b>یک‌کلمه‌ای</b> کمک می‌کنند حدس‌زننده‌ی تیمشان واژه‌ی مخفی را پیدا کند. تیمی که حدس درست بیشتری بزند برنده است.</p>
      <h3>شروع</h3>
      <ul class="guide-list">
        <li>یک نفر <b>اتاق می‌سازد</b> و کد چهار رقمی را به بقیه می‌دهد. بقیه با همان کد <b>وارد</b> می‌شوند.</li>
        <li>میزبان تیم‌ها را می‌چیند. با لمس اسم تیم می‌شود اسمش را عوض کرد.</li>
      </ul>
      <h3>هر نوبت</h3>
      <ol class="guide-steps">
        <li><b>حدس‌زننده</b> مشخص می‌شود و واژه را نمی‌بیند. تا همه‌ی تیم یک‌بار حدس نزده‌اند، کسی دوباره حدس‌زننده نمی‌شود.</li>
        <li>هم‌تیمی‌ها از بین <b>سه واژه</b> یکی را انتخاب می‌کنند. انتخاب بیشترِ تیم برنده است.</li>
        <li>هر هم‌تیمی <b>فقط یک کلمه</b> سرنخ می‌نویسد. سرنخ‌های تکراری خودکار خط می‌خورند.</li>
        <li>تیم <b>حریف</b> سرنخ‌ها را بررسی می‌کند. سرنخی که بیشترِ حریف خطش بزنند حذف می‌شود.</li>
        <li>سرنخ‌های باقی‌مانده، با اسم نویسنده، به حدس‌زننده می‌رسد و او حدسش را می‌نویسد.</li>
        <li>حدس درست یعنی <b>یک امتیاز</b>. اگر حدس نزدیک باشد (مثلاً جمع یا غلط تایپی)، همه رأی می‌دهند.</li>
      </ol>
      <h3>نکته</h3>
      <p class="guide-tip">سرنخ خیلی واضح را حریف خط می‌زند و سرنخ تکراری هم حذف می‌شود؛ پس سرنخی بنویس که فقط هم‌تیمی‌ات بفهمد.</p>
      <button class="btn primary big" data-act="rules-close">فهمیدم</button>
    </div>
  </div>`;
}

function viewAvatars() {
  return `
  <div class="overlay" data-act="avatars-close" data-key="avatars">
    <div class="sheet" data-stop>
      <h2>آواتارت را انتخاب کن</h2>
      <div class="avatars all" role="radiogroup" aria-label="همه‌ی آواتارها">
        ${AVATARS.map((a) => `<button class="avatar ${a === ui.avatar ? 'on' : ''}" data-act="avatar-pick" data-v="${a}" aria-label="آواتار">${avHtml(a)}</button>`).join('')}
      </div>
    </div>
  </div>`;
}

function viewTeamName() {
  const t = ui.teamEdit;
  return `
  <div class="overlay" data-act="team-close" data-key="team-${t}">
    <form class="sheet" data-stop data-form="teamname">
      <h2>اسم تیم</h2>
      <input id="teamname" data-model="teamName" maxlength="14" autocomplete="off" placeholder="مثلاً ستاره‌ها" value="${esc(ui.teamName)}">
      <button class="btn primary big ${t ? 'tc-1' : 'tc-0'}" ${ui.teamName.trim() ? '' : 'disabled'}>ذخیره</button>
    </form>
  </div>`;
}

function quickAvatars() {
  const q = AVATARS.slice(0, QUICK);
  if (!q.includes(ui.avatar)) q[QUICK - 1] = ui.avatar;
  return q;
}

// ---------- لابی ----------
function playerChip(p, host, canEdit) {
  const s = session.state;
  return `<li class="chip ${p.online ? '' : 'off'} ${p.id === session.id ? 'me' : ''}" data-key="pl-${p.id}">
    <button class="chip-main" ${canEdit ? `data-act="move" data-v="${p.id}"` : 'disabled'}>
      ${avatarOf(p)}<span class="chip-name">${esc(p.name)}</span>
      ${p.id === s.hostId ? `<span class="crown" title="میزبان">${icon.crown}</span>` : ''}
    </button>
    ${canEdit && p.id !== s.hostId ? `<button class="chip-x" data-act="kick" data-v="${p.id}" aria-label="حذف">${icon.x}</button>` : ''}
  </li>`;
}

function stepper(label, key, value, step, unit) {
  return `<div class="stepper">
    <span class="stepper-label">${label}</span>
    <div class="stepper-ctl">
      <button data-act="set" data-k="${key}" data-v="${value + step}" aria-label="بیشتر">+</button>
      <b>${fa(value)}<small>${unit}</small></b>
      <button data-act="set" data-k="${key}" data-v="${value - step}" aria-label="کمتر">−</button>
    </div>
  </div>`;
}

function canName(t) {
  const me = session.state.players[session.id];
  return session.role === 'host' || me?.team === t;
}

function viewLobby() {
  const s = session.state;
  const isHost = session.role === 'host';
  const players = Object.values(s.players).sort((a, b) => a.joinedAt - b.joinedAt);
  const st = s.settings;
  const reason = isHost ? session.game.canStart() : null;
  return `
  <section class="screen lobby" data-key="lobby">
    <div class="topbar">
      <button class="icon-btn" data-act="leave" aria-label="خروج">${icon.back}</button>
      ${logo('sm')}
      <span class="spacer"></span>
      ${themeBtn()}${muteBtn()}
    </div>

    <div class="card room">
      <div class="room-code">
        <span class="muted">کد اتاق</span>
        <b class="digits code-big">${[...fa(s.code)].map((d, i) => `<i style="--i:${i}">${d}</i>`).join('')}</b>
        <button class="btn ghost small" data-act="share">${icon.share}<span>دعوت دوستان</span></button>
      </div>
    </div>

    <div class="teams ${Date.now() - (ui.shuffling || 0) < 900 ? 'shuffling' : ''}">
      ${[0, 1].map((t) => {
        const list = players.filter((p) => p.team === t);
        return `<div class="team team-${t}">
          <button class="team-head" data-act="team-edit" data-v="${t}" ${canName(t) ? '' : 'disabled'}><span class="team-name">تیم ${tn(t)}</span>${canName(t) ? `<span class="edit">${icon.edit}</span>` : ''}<span class="count">${fa(list.length)}</span></button>
          <ul class="chips">${list.map((p) => playerChip(p, s.hostId, isHost)).join('') || '<li class="empty">هنوز کسی نیست</li>'}</ul>
          ${isHost ? `<button class="add-bot" data-act="bot" data-v="${t}">${icon.bot}<span>افزودن ربات</span></button>` : ''}
        </div>`;
      }).join('')}
    </div>
    ${isHost ? `<div class="row">
        <button class="btn ghost small" data-act="shuffle">${icon.shuffle}<span>چیدن تصادفی تیم‌ها</span></button>
        <span class="hint">برای جابه‌جایی، روی اسم بزن</span>
      </div>` : ''}

    <div class="card settings ${isHost ? '' : 'readonly'}">
      <h3>تنظیمات</h3>
      ${isHost ? `
        ${stepper('تعداد دور', 'rounds', st.rounds, 1, '')}
        ${stepper('زمان سرنخ', 'clueTime', st.clueTime, 10, 'ثانیه')}
        ${stepper('زمان حدس', 'guessTime', st.guessTime, 5, 'ثانیه')}
        <p class="hint words-src">${session.wordCount ? `${fa(session.wordCount)} واژه ${session.wordsFrom === 'server' ? 'از سرور' : session.wordsFrom === 'cache' ? '(نسخه‌ی ذخیره‌شده)' : '(نسخه‌ی داخل برنامه)'}` : 'بانک واژه بارگیری نشد'}</p>` : `
        <p class="summary">${fa(st.rounds)} دور · سرنخ ${fa(st.clueTime)} ثانیه · حدس ${fa(st.guessTime)} ثانیه</p>`}
    </div>

    <div class="bottom">
      ${isHost
        ? `<button class="btn primary big" data-act="start" ${reason ? 'disabled' : ''}>شروع بازی</button>
           ${reason ? `<p class="hint center">${reason}</p>` : ''}`
        : `<p class="waiting"><span class="dots"><i></i><i></i><i></i></span>منتظر شروع از طرف میزبان</p>`}
    </div>
  </section>`;
}

// ---------- بازی ----------
function scoreboard() {
  const s = session.state;
  const t = s.turn;
  const total = s.settings.rounds;
  const round = Math.min(total, Math.floor(s.turnNo / 2) + 1);
  return `<div class="scoreboard">
    <div class="score team-0 ${t?.team === 0 ? 'active' : ''}"><span>تیم ${tn(0)}</span><b data-key="sc0-${s.scores[0]}" class="pop">${fa(s.scores[0])}</b></div>
    <div class="round"><small>دور</small><b>${fa(round)}<span> از ${fa(total)}</span></b></div>
    <div class="score team-1 ${t?.team === 1 ? 'active' : ''}"><span>تیم ${tn(1)}</span><b data-key="sc1-${s.scores[1]}" class="pop">${fa(s.scores[1])}</b></div>
  </div>`;
}

function role() {
  const s = session.state;
  const t = s.turn;
  const me = s.players[session.id];
  if (!t || !me) return 'spectator';
  if (t.guesserId === session.id) return 'guesser';
  return me.team === t.team ? 'cluer' : 'opp';
}

function wordCard(word, small = false) {
  return `<div class="word-card ${small ? 'small' : ''}"><span class="muted">واژه‌ی مخفی</span><b data-key="w-${esc(word)}" class="pop">${esc(word)}</b></div>`;
}

function statusRow(ids, doneFn, doneLabel) {
  return `<ul class="status">${ids.map((p) => `<li class="${doneFn(p) ? 'done' : ''}" data-key="st-${p.id}">${avatarOf(p)}<span>${esc(p.name)}</span>${doneFn(p) ? `<i>${icon.check}</i>` : ''}</li>`).join('')}</ul>`;
}

function clueList(t, mode) {
  // mode: view | strike | guesser | reveal
  const s = session.state;
  const opp = Object.values(s.players).filter((p) => p.team !== t.team && p.online);
  let items = t.list;
  if (mode === 'guesser') items = items.filter((c) => !c.removed);
  if (!items.length) {
    return `<p class="empty-clues">${mode === 'guesser' ? 'همه‌ی سرنخ‌ها حذف شدند! فقط می‌شود حدس شانسی زد.' : 'سرنخی نوشته نشد.'}</p>`;
  }
  return `<ul class="clues m-${mode}">${items.map((c, i) => {
    const mine = c.strikes.includes(session.id);
    const cls = [c.dup ? 'dup' : '', c.removed ? 'removed' : '', mine ? 'mine' : ''].join(' ');
    let tag = '';
    if (mode !== 'guesser') {
      if (c.dup) tag = '<em class="t-dup">تکراری</em>';
      else if (c.removed) tag = '<em class="t-rm">حذف حریف</em>';
      else if (c.strikes.length) tag = `<em class="t-part">${fa(c.strikes.length)} از ${fa(opp.length)}</em>`;
    }
    const by = mode === 'strike' ? '' : `<small class="by">${avatarOf(s.players[c.pid])}${nameOf(c.pid)}</small>`;
    const inner = `<span class="clue-text">${esc(c.text)}</span>${tag}${by}`;
    const clickable = mode === 'strike' && !c.dup && !t.confirms.includes(session.id);
    return `<li class="clue ${cls}" style="--i:${i}" data-key="c-${c.id}">
      ${clickable ? `<button data-act="strike" data-v="${c.id}">${inner}</button>` : `<div>${inner}</div>`}
    </li>`;
  }).join('')}</ul>`;
}

function viewPick(t, r) {
  const s = session.state;
  const pickers = Object.values(s.players).filter((p) => p.team === t.team && p.id !== t.guesserId && p.online && !p.bot);
  if (r === 'cluer') {
    const mine = t.picks[session.id];
    const done = t.pickDone.includes(session.id);
    return `
      <p class="role-line">یک واژه برای <b>${nameOf(t.guesserId)}</b> انتخاب کن</p>
      <ul class="options">${t.options.map((w, i) => {
        const voters = Object.entries(t.picks).filter(([, v]) => v === i).map(([pid]) => s.players[pid]);
        return `<li style="--i:${i}" data-key="op-${i}">
          <button class="option opt-${i} ${mine === i ? 'on' : ''}" ${done ? 'disabled' : `data-act="pick" data-v="${i}"`}>
            <b>${esc(w)}</b>
            <span class="voters">${voters.map((p) => `<span class="voter" data-key="vt-${i}-${p?.id}"><i>${avHtml(p?.avatar)}</i><small>${esc(p?.name || '')}</small></span>`).join('')}</span>
            ${mine === i ? `<span class="tick">${icon.check}</span>` : ''}
          </button>
        </li>`;
      }).join('')}</ul>
      ${statusRow(pickers, (p) => t.pickDone.includes(p.id))}
      ${done
        ? `<button class="btn ghost big" data-act="pickundo">منتظر بقیه… (تغییر انتخاب)</button>`
        : `<button class="btn primary big" data-act="pickok" ${mine == null ? 'disabled' : ''}>تأیید</button>`}
      <p class="hint center">انتخاب بیشترِ تیم، واژه‌ی اصلی می‌شود. زمان بعد از تأیید همه شروع می‌شود.</p>`;
  }
  return `<div class="center-block">
    ${r === 'guesser' ? PEEK : '<div class="eyes">🤔</div>'}
    <h2>${r === 'guesser' ? 'تو باید حدس بزنی!' : `تیم ${tn(t.team)} دارد واژه انتخاب می‌کند`}</h2>
    <p class="muted">${r === 'guesser' ? 'چشم‌هایت را ببند. هم‌تیمی‌هایت دارند واژه انتخاب می‌کنند.' : 'وقتی واژه انتخاب شد، تو هم آن را می‌بینی.'}</p>
    ${statusRow(pickers, (p) => t.pickDone.includes(p.id))}
  </div>`;
}

function viewClue(t, r) {
  const s = session.state;
  const team = Object.values(s.players).filter((p) => p.team === t.team && p.id !== t.guesserId && p.online);
  const written = (p) => !!t.clues[p.id];
  if (r === 'guesser') {
    return `<div class="center-block">
      ${PEEK}
      <h2>تو باید حدس بزنی!</h2>
      <p class="muted">چشم‌هایت را ببند. هم‌تیمی‌هایت دارند سرنخ می‌نویسند.</p>
      ${statusRow(team, written)}
    </div>`;
  }
  if (r === 'cluer') {
    const mine = t.clues[session.id];
    const err = ui.clue ? validateClue(ui.clue, t.word) : null;
    return `
      <div class="word-strip opt-${t.pickIndex ?? 0}"><span>واژه</span><b data-key="w-${esc(t.word)}" class="pop">${esc(t.word)}</b></div>
      ${mine
        ? `<div class="clue-box sent" data-key="sent">
             <span class="muted">سرنخ تو</span>
             <b class="pop">${esc(mine.text)}</b>
             <button class="btn ghost small" data-act="unclue">ویرایش</button>
           </div>`
        : `<form class="clue-form-big" data-form="clue" data-key="clueform">
            <label class="clue-box ${err ? 'bad' : ''}" for="clue">
              <span class="muted">سرنخ یک‌کلمه‌ای برای ${nameOf(t.guesserId)}</span>
              <input id="clue" data-model="clue" maxlength="24" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" placeholder="بنویس…" value="${esc(ui.clue)}">
              <span class="field-msg ${err ? 'bad' : ''}">${err ? esc(err) : 'فقط یک کلمه. تکراری‌ها خط می‌خورند!'}</span>
            </label>
            <button class="btn primary big" ${!ui.clue || err ? 'disabled' : ''}>ثبت سرنخ</button>
          </form>`}
      ${statusRow(team, written)}`;
  }
  return `
    <p class="role-line">تیم ${tn(t.team)} سرنخ می‌نویسد؛ آماده‌ی خط زدن باش</p>
    ${wordCard(t.word)}
    ${statusRow(team, written)}
    <p class="muted center">وقتی همه نوشتند، سرنخ‌ها را می‌بینی و می‌توانی آن‌هایی را که زیادی لو می‌دهند خط بزنی.</p>`;
}

function viewFilter(t, r) {
  const s = session.state;
  const opp = Object.values(s.players).filter((p) => p.team !== t.team && p.online);
  if (r === 'guesser') {
    return `<div class="center-block">
      <div class="eyes">✂️</div>
      <h2>حریف دارد سرنخ‌ها را بررسی می‌کند</h2>
      ${statusRow(opp, (p) => t.confirms.includes(p.id))}
    </div>`;
  }
  if (r === 'opp') {
    const confirmed = t.confirms.includes(session.id);
    return `
      <p class="role-line">سرنخ‌هایی را که زیادی لو می‌دهند <b>خط بزن</b></p>
      ${wordCard(t.word, true)}
      <p class="hint center">سرنخی که بیشتر اعضای تیمت خطش بزنند حذف می‌شود.</p>
      ${clueList(t, 'strike')}
      ${statusRow(opp, (p) => t.confirms.includes(p.id))}
      ${confirmed
        ? `<button class="btn ghost big" data-act="unconfirm">منتظر بقیه… (برگرد و تغییر بده)</button>`
        : `<button class="btn primary big tc-${1 - t.team}" data-act="confirm">تأیید</button>`}`;
  }
  return `
    <p class="role-line">تیم ${tn(1 - t.team)} در حال بررسی و تأیید سرنخ‌هاست</p>
    ${wordCard(t.word, true)}
    ${clueList(t, 'view')}
    ${statusRow(opp, (p) => t.confirms.includes(p.id))}`;
}

function viewGuess(t, r) {
  if (r === 'guesser') {
    return `
      <p class="role-line">سرنخ‌های تیمت رسید. حدست چیست؟</p>
      ${clueList(t, 'guesser')}
      <form class="clue-form" data-form="guess" data-key="guessform">
        <input id="guess" data-model="guess" maxlength="30" autocomplete="off" spellcheck="false" placeholder="حدس تو" value="${esc(ui.guess)}">
        <button class="btn primary" ${ui.guess.trim() ? '' : 'disabled'}>حدس</button>
      </form>
      <button class="btn ghost" data-act="giveup">نمی‌دانم</button>`;
  }
  return `
    <p class="role-line"><b>${nameOf(t.guesserId)}</b> دارد فکر می‌کند…</p>
    ${wordCard(t.word, true)}
    ${clueList(t, 'view')}`;
}

function guessCard(t) {
  const ok = t.verdict === 'correct' ? 'ok' : t.verdict ? 'no' : '';
  return `<div class="guess-card ${ok}" data-key="g-${t.id}">
    <span class="muted">حدس ${nameOf(t.guesserId)}</span>
    <b class="pop">${esc(t.guess)}</b>
  </div>`;
}

function guesserBar(t) {
  const s = session.state;
  const g = s.players[t.guesserId];
  const me = t.guesserId === session.id;
  return `<div class="guesser-bar team-${t.team} ${me ? 'me' : ''}" data-key="gb-${t.id}">
    <span class="gb-label">🎯 حدس‌زننده</span>
    ${avatarOf(g)}<b>${me ? 'تو' : esc(g?.name || '؟')}</b>
    <span class="gb-team">تیم ${tn(t.team)}</span>
  </div>`;
}

function viewVote(t) {
  const s = session.state;
  const my = t.votes[session.id];
  const online = Object.values(s.players).filter((p) => p.online);
  return `
    <p class="role-line">این حدس قبول است؟</p>
    ${guessCard(t)}
    ${wordCard(t.word, true)}
    <div class="vote-row">
      <button class="btn vote ok ${my === true ? 'on' : ''}" data-act="vote" data-v="1">قبول است</button>
      <button class="btn vote no ${my === false ? 'on' : ''}" data-act="vote" data-v="0">قبول نیست</button>
    </div>
    ${statusRow(online, (p) => p.id in t.votes)}`;
}

function viewReveal(t) {
  const isHost = session.role === 'host';
  const s = session.state;
  const last = s.turnNo + 1 >= s.settings.rounds * 2;
  const map = {
    correct: ['درست بود!', `یک امتیاز برای تیم ${tn(t.team)}`, 'win'],
    wrong: ['اشتباه بود', 'امتیازی نگرفتید', 'lose'],
    giveup: ['نمی‌دانست', 'امتیازی نگرفتید', 'lose'],
    timeout: ['وقت تمام شد', 'امتیازی نگرفتید', 'lose'],
  };
  const [title, sub, cls] = map[t.verdict] || map.wrong;
  return `
    <div class="result ${cls}" data-key="res-${t.id}">
      ${cls === 'win' ? '<div class="burst"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' : ''}
      <h2>${title}</h2>
      <p>${sub}</p>
    </div>
    ${t.guess ? guessCard(t) : ''}
    ${t.voteResult ? `<p class="center muted">رأی: ${fa(t.voteResult.yes)} موافق، ${fa(t.voteResult.no)} مخالف</p>` : ''}
    ${wordCard(t.word, !!t.guess)}
    ${clueList(t, 'reveal')}
    <div class="bottom">
      ${isHost ? `<button class="btn primary big" data-act="next">${last ? 'دیدن نتیجه‌ی نهایی' : 'نوبت بعدی'}</button>`
        : `<p class="waiting"><span class="dots"><i></i><i></i><i></i></span>منتظر میزبان</p>`}
    </div>`;
}

function viewEnd() {
  const s = session.state;
  const [a, b] = s.scores;
  const winner = a === b ? -1 : a > b ? 0 : 1;
  const isHost = session.role === 'host';
  return `
  <section class="screen end" data-key="end">
    <div class="winner ${winner >= 0 ? `team-${winner}` : ''}">
      ${winner >= 0 ? '<img class="trophy-img" src="./img/trophy.webp" alt="جام">' : '<div class="trophy">🤝</div>'}
      <h1>${winner >= 0 ? `تیم ${tn(winner)} برد!` : 'مساوی!'}</h1>
      <p class="final digits">${fa(a)} <span>—</span> ${fa(b)}</p>
    </div>
    ${s.awards?.length ? `<h3 class="awards-title">جایزه‌ها</h3>
    <ul class="awards">${s.awards.map((w, i) => {
      const p = s.players[w.pid];
      return `<li style="--i:${i}" data-key="aw-${w.key}">${avatarOf(p)}<div><b>${w.title}</b><span>${esc(p?.name || '')}</span><small>${w.desc}${typeof w.value === 'string' ? ` · ${fa(w.value)}` : ''}</small></div></li>`;
    }).join('')}</ul>` : ''}
    <div class="bottom">
      ${isHost ? `<button class="btn primary big" data-act="again">دوباره با همین جمع</button>` : `<p class="waiting">میزبان می‌تواند بازی را دوباره شروع کند</p>`}
      <button class="btn ghost" data-act="leave">خروج</button>
    </div>
  </section>`;
}

function viewGame() {
  const s = session.state;
  const t = s.turn;
  const r = role();
  let body = '';
  let deadlineTotal = 0;
  if (s.phase === 'pick') body = viewPick(t, r);
  else if (s.phase === 'clue') { body = viewClue(t, r); deadlineTotal = s.settings.clueTime; }
  else if (s.phase === 'filter') body = viewFilter(t, r);
  else if (s.phase === 'guess') { body = viewGuess(t, r); deadlineTotal = s.settings.guessTime; }
  else if (s.phase === 'vote') { body = viewVote(t); deadlineTotal = s.settings.voteTime; }
  else if (s.phase === 'reveal') body = viewReveal(t);
  return `
  <section class="screen game team-turn-${t.team}" data-key="game">
    <div class="topbar">
      <button class="icon-btn" data-act="leave" aria-label="خروج">${icon.back}</button>
      ${scoreboard()}
      ${themeBtn()}${muteBtn()}
    </div>
    ${guesserBar(t)}
    ${timer(t.deadline, deadlineTotal)}
    <div class="phase" data-key="ph-${t.id}-${s.phase}">${body}</div>
  </section>`;
}

function view() {
  const s = session.state;
  let main;
  if (session.status === 'kicked') {
    main = `<section class="screen center-block" data-key="kicked"><div class="eyes">👋</div><h2>میزبان تو را از اتاق بیرون کرد</h2><button class="btn primary" data-act="home">باشه</button></section>`;
  } else if (!s || session.status === 'idle' || session.status === 'connecting' && !s) {
    main = viewHome();
  } else if (s.phase === 'lobby') main = viewLobby();
  else if (s.phase === 'end') main = viewEnd();
  else main = viewGame();
  const banner = session.role === 'guest' && session.hostLost && session.status === 'ready'
    ? `<div class="banner" data-key="lost">ارتباط با میزبان قطع شده؛ منتظر برگشتش هستیم…</div>` : '';
  return `${banner}${main}${ui.rules ? viewRules() : ''}${ui.avatarsOpen ? viewAvatars() : ''}${ui.teamEdit != null && session.state?.phase === 'lobby' ? viewTeamName() : ''}${ui.toast ? `<div class="toast" data-key="toast-${esc(ui.toast)}">${esc(ui.toast)}</div>` : ''}`;
}

function render() {
  const s = session.state;
  const key = s ? `${s.phase}-${s.turn?.id || ''}` : 'none';
  if (key !== lastPhaseKey) {
    if (s?.turn && lastPhaseKey) buzz(s.phase === 'reveal' ? [30, 40, 30] : 25);
    if (s && lastPhaseKey) phaseFx(s);
    if (s?.phase === 'clue') ui.clue = '';
    if (s?.phase === 'guess') ui.guess = '';
    lastPhaseKey = key;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  lobbyFx();
  morph(app, view());
}

let lastCount = 0;
function phaseFx(s) {
  const t = s.turn;
  if (s.phase === 'reveal') {
    if (t.verdict === 'correct') { play('correct'); setTimeout(() => confetti({ count: 90 }), 120); }
    else play('wrong');
  } else if (s.phase === 'end') {
    play('win'); setTimeout(() => confetti({ count: 180 }), 200);
  } else if (s.phase === 'clue' || s.phase === 'guess') play('reveal');
  else play('phase');
}

function lobbyFx() {
  const s = session.state;
  const n = s ? Object.keys(s.players).length : 0;
  if (s?.phase === 'lobby' && n > lastCount && lastCount) play('join');
  lastCount = n;
}

function toast(msg) {
  ui.toast = msg;
  render();
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { ui.toast = ''; render(); }, 2200);
}

// ---------- کنش‌ها ----------
function profile() { return { name: ui.name.trim() || 'بی‌نام', avatar: ui.avatar }; }

async function doCreate(resume) {
  if (!ui.name.trim()) { ui.error = 'اول اسمت را بنویس'; render(); document.getElementById('name')?.focus(); return; }
  ui.busy = true; ui.error = ''; render();
  try { await session.host(profile(), resume); }
  catch (e) { console.error(e); session.leave(); ui.error = 'اتصال به سرور برقرار نشد. اینترنت را بررسی کن.'; }
  ui.busy = false; render();
}

async function doJoin(code) {
  if (!ui.name.trim()) { ui.error = 'اول اسمت را بنویس'; render(); document.getElementById('name')?.focus(); return; }
  ui.busy = true; ui.error = ''; render();
  try { await session.join(code, profile()); }
  catch (e) { console.error(e); session.leave(); ui.error = e.message === 'not-found' ? 'اتاقی با این کد پیدا نشد' : 'اتصال به سرور برقرار نشد. اینترنت را بررسی کن.'; }
  ui.busy = false; render();
}

const actions = {
  avatar: (v) => { ui.avatar = v; lsSet('radpa.avatar', v); },
  create: () => doCreate(),
  join: () => doJoin(ui.code),
  resume: () => {
    const sv = savedSession();
    if (!sv) return;
    if (sv.role === 'host') doCreate(hostResumeData());
    else doJoin(sv.code);
  },
  rules: () => { ui.rules = true; },
  avatars: () => { ui.avatarsOpen = true; },
  'avatars-close': () => { ui.avatarsOpen = false; },
  'avatar-pick': (v) => { ui.avatar = v; lsSet('radpa.avatar', v); ui.avatarsOpen = false; },
  'team-edit': (v) => { const t = Number(v); if (!canName(t)) return; ui.teamEdit = t; ui.teamName = session.state.teamNames?.[t] || TEAM[t]; setTimeout(() => document.getElementById('teamname')?.select(), 60); },
  'team-close': () => { ui.teamEdit = null; },
  'rules-close': () => { ui.rules = false; },
  leave: () => {
    if (session.state && session.state.phase !== 'lobby' && session.state.phase !== 'end' && !confirmLeave()) return;
    session.leave(); session.state = null; session.role = null;
  },
  home: () => { session.status = 'idle'; session.state = null; },
  share: async () => {
    const code = session.state.code;
    const url = `${WEB_URL}?room=${code}`;
    const text = `بیا تک‌سرنخ بازی کنیم! کد اتاق: ${fa(code)}`;
    try {
      if (navigator.share) await navigator.share({ title: 'تک‌سرنخ', text, url });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('لینک دعوت کپی شد'); }
    } catch {}
  },
  shuffle: () => { ui.shuffling = Date.now(); session.hostDo((g) => g.shuffleTeams()); },
  move: (v) => session.hostDo((g) => g.movePlayer(v)),
  kick: (v) => session.hostDo((g) => g.kick(v)),
  set: (v, el) => session.hostDo((g) => g.updateSettings({ [el.dataset.k]: Number(v) })),
  bot: (v) => { play('join'); session.hostDo((g) => g.addBot(Number(v))); },
  mute: () => { toggleMute(); },
  theme: () => { const t = isDark() ? 'light' : 'dark'; applyTheme(t); lsSet('radpa.theme', t); },
  pick: (v) => { play('select'); buzz(10); session.act({ type: 'pick', index: Number(v) }); },
  pickok: () => { play('submit'); session.act({ type: 'pickok' }); },
  pickundo: () => session.act({ type: 'pickundo' }),
  start: () => session.hostDo((g) => g.start()),
  unclue: () => { ui.clue = session.state.turn.clues[session.id]?.text || ''; session.act({ type: 'unclue' }); },
  strike: (v) => {
    buzz(10);
    const c = session.state.turn.list.find((x) => x.id === v);
    play(c?.strikes.includes(session.id) ? 'unstrike' : 'strike');
    session.act({ type: 'strike', id: v });
  },
  confirm: () => { play('submit'); session.act({ type: 'confirm' }); },
  unconfirm: () => session.act({ type: 'unconfirm' }),
  giveup: () => session.act({ type: 'giveup' }),
  vote: (v) => { play('select'); session.act({ type: 'vote', ok: v === '1' }); },
  next: () => session.hostDo((g) => g.next()),
  again: () => session.hostDo((g) => g.backToLobby()),
};

let leaveArmed = 0;
function confirmLeave() {
  if (Date.now() - leaveArmed < 3000) return true;
  leaveArmed = Date.now();
  toast(session.role === 'host' ? 'با خروج میزبان بازی تمام می‌شود. دوباره بزن تا خارج شوی.' : 'برای خروج دوباره بزن');
  return false;
}

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (el.classList.contains('overlay') && e.target.closest('[data-stop]')) return;
  e.preventDefault();
  unlock();
  const fn = actions[el.dataset.act];
  if (!['strike', 'pick', 'vote', 'confirm', 'pickok', 'bot', 'mute'].includes(el.dataset.act)) play('tap');
  if (fn) { Promise.resolve(fn(el.dataset.v, el)).then(() => render()); render(); }
});

app.addEventListener('input', (e) => {
  const el = e.target;
  const m = el.dataset.model;
  if (!m) return;
  if (m === 'code') {
    const v = toLatinDigits(el.value).replace(/\D/g, '').slice(0, 4);
    ui.code = v;
    el.value = fa(v);
    if (v.length === 4) el.blur();
  } else {
    ui[m] = el.value;
    if (m === 'name') lsSet('radpa.name', el.value.trim());
  }
  ui.error = '';
  render();
});

app.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target.dataset.form;
  if (f === 'clue') {
    const t = session.state.turn;
    if (!ui.clue || validateClue(ui.clue, t.word)) return;
    session.act({ type: 'clue', text: ui.clue });
    ui.clue = '';
    buzz(15);
    play('submit');
  } else if (f === 'teamname') {
    const name = ui.teamName.trim().replace(/^تیم\s+/, '').slice(0, 14);
    if (name) session.act({ type: 'teamname', team: ui.teamEdit, name });
    ui.teamEdit = null;
    play('submit');
  } else if (f === 'guess') {
    if (!ui.guess.trim()) return;
    session.act({ type: 'guess', text: ui.guess });
    play('submit');
    ui.guess = '';
  }
  document.activeElement?.blur();
  render();
});

app.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'code' && ui.code.length === 4) doJoin(ui.code);
});

// شمارش معکوس بدون رندر کامل
setInterval(() => {
  for (const el of document.querySelectorAll('[data-deadline]')) {
    const left = Number(el.dataset.deadline) - session.serverNow();
    const total = Number(el.dataset.total) || 1;
    const sec = Math.max(0, Math.ceil(left / 1000));
    const num = el.querySelector('.timer-num');
    const txt = fa(sec);
    if (num.textContent !== txt) {
      num.textContent = txt;
      if (sec <= 5 && sec > 0) { buzz(8); play('urgent'); }
      else if (sec <= 10 && sec > 0) { play('tick'); buzz(4); }
    }
    el.classList.toggle('urgent', sec <= 10);
    el.querySelector('.timer-bar span').style.transform = `scaleX(${Math.max(0, Math.min(1, left / total))})`;
  }
}, 200);

render();

if (params.get('net') === 'local') window.__radpa = session;

// تمام‌صفحه: در مرورگر با اولین لمس (برنامه‌ی نصب‌شده و اندروید خودشان تمام‌صفحه‌اند)
const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
if (!window.Capacitor?.isNativePlatform?.() && !standalone) {
  const goFull = () => {
    const el = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) Promise.resolve(req.call(el, { navigationUI: 'hide' })).catch(() => {});
  };
  addEventListener('pointerup', goFull, { passive: true });
}

// نسخه‌ی وب نصب‌شدنی (PWA) — فقط در مرورگر، نه داخل برنامه‌ی اندروید
if ('serviceWorker' in navigator && !window.Capacitor?.isNativePlatform?.() && location.protocol === 'https:') {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
