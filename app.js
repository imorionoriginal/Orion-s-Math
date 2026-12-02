'use strict';
/* OrionsMath — minimal mental arithmetic trainer (offline PWA, TR/EN). */

const VERSION = '1.1.0';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sec = (ms, d = 2) => (ms / 1000).toFixed(d);
const avg = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
const median = (a) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const fmtClock = (ms) => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const fmtElapsed = (ms) => { const t = Math.max(0, ms / 1000); return t < 60 ? t.toFixed(1) : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; };
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/* ---------- i18n ---------- */
const I18N = {
  tr: {
    navPlay: 'Oyna', navStats: 'İstatistik', navSettings: 'Ayarlar', install: 'Yükle',
    pause: 'Duraklat', skip: 'Atla', paused: 'Duraklatıldı', resume: 'Devam', restart: 'Yeniden başla', finish: 'Bitir ve sonuçlar', toMenu: 'Menüye dön',
    start: 'Başla', record: 'Rekor', todayBest: 'Bugünün en iyisi', noRecord: 'henüz yok',
    optTime: 'Süre', optQuestions: 'Soru sayısı', optStart: 'Başlangıç süresi', optLimit: 'Soru başına süre', optOps: 'İşlemler',
    custom: 'Özel', customPrompt: 'Özel değer ({u}):', rangeErr: '1 ile 3600 arasında bir sayı gir', needOneOp: 'En az bir işlem seçili olmalı',
    hintKeys: 'Enter başla · 1–8 mod · Esc duraklat · Tab atla',
    sec: 'sn', min: 'dk', q: 'soru',
    m_timed: 'Klasik', d_timed: 'Süre bitene kadar en çok doğru',
    m_sprint: 'Sprint', d_sprint: 'Belirli sayıda soruyu en hızlı çöz',
    m_survival: 'Hayatta Kal', d_survival: 'Doğru süre kazandırır, hata süre götürür',
    m_sudden: 'Ani Ölüm', d_sudden: 'İlk hatada oyun biter',
    m_chain: 'Zincir', d_chain: 'Her cevap bir sonraki sorunun başı olur',
    m_daily: 'Günlük', d_daily: 'Bugünün sabit soruları, 60 saniye',
    m_zen: 'Zen', d_zen: 'Süre yok, sadece pratik',
    m_drill: 'Zayıf Nokta', d_drill: 'En yavaş ve en çok hata yaptığın sorular',
    op_add: 'Toplama', op_sub: 'Çıkarma', op_mul: 'Çarpma', op_div: 'Bölme',
    liveRate: '{r} soru/dk · son {t} sn', needGames: 'Önce birkaç oyun oyna; zayıf noktalar oyunlarından çıkarılır', saveFail: 'Kaydedilemedi: depolama dolu olabilir',
    scoreCorrect: 'doğru', scoreSeconds: 'saniye', firstScore: 'İlk skor', newRecord: 'Yeni rekor · önceki {p}', behindBest: 'Rekor {p} · {d}',
    secBehind: '+{d} sn', fewer: '{d} eksik', pausedNoRecord: 'Duraklatıldı · rekora sayılmaz', incomplete: 'Tamamlanmadı',
    tCorrect: 'doğru', tWrong: 'hata', tRate: 'soru/dk', tAvg: 'ort. sn', tFirst: 'ilk denemede', tSkips: 'atlanan', tMedian: 'medyan sn', tFastest: 'en hızlı sn',
    analysis: 'Analiz', review: 'Hatalar ve yavaşlar', slowNote: 'yavaş > {t} sn', noReview: 'Hata ya da belirgin yavaşlık yok.',
    details: 'Detaylar', perOp: 'İşlem bazında', thOp: 'İşlem', thN: 'Soru', thAvg: 'Ort. sn', thMiss: 'Hata',
    allProblems: 'Tüm sorular ({n})', skipped: 'atlandı', nMiss: '{n} hata', slow: 'yavaş',
    again: 'Tekrar oyna', practice: 'Bu hataları çalış', copy: 'Sonucu kopyala', copied: 'Kopyalandı', menu: 'Menü',
    noPractice: 'Çalışılacak hata yok', reviewLabel: 'Hata tekrarı',
    insSlowOp: '<b>{a}</b> en yavaş işlemin ({t} sn), {b} işleminden {x}× yavaş.',
    insMissOp: 'En çok hatayı <b>{a}</b> işleminde yaptın ({m} hata / {n} soru).',
    insLongest: 'En uzun takıldığın: <b>{p}</b> ({t} sn).',
    insFatigue: 'İkinci yarıda yavaşladın ({a} → {b} sn). Kısa oyunlarla dayanıklılık çalış.',
    insWarm: 'Oyun ilerledikçe hızlandın ({a} → {b} sn).',
    insTrend: 'Son {n} oyun ortalamana göre <b>{d}%</b>.',
    insClean: 'Hatasız oyun. Sıradaki adım: aralıkları büyüt ya da süreyi kısalt.',
    insKnockout: '<b>{p}</b> sorusunda elendin.', insTimeout: '<b>{p}</b> sorusunda süre doldu.',
    noData: 'Henüz veri yok', noDataSub: 'Birkaç oyun oynadığında gelişimin, zayıf noktaların ve rekorların burada görünür.',
    sGames: 'oyun', sSolved: 'çözülen soru', sAcc: 'ilk denemede doğru', sStreak: 'gün serisi',
    progress: 'Gelişim', chartInfo: '{n} oyun · rekor {b}', chartDelta: ' · ilk 5 oyuna göre {d}', gamesBest: '{n} oyun · rekor {b}',
    opSpeed: 'İşlem hızı', last40: 'son 40 oyun', heatmap: 'Isı haritası', heatNote: 'kırmızı kenar = hata', fast: 'hızlı', slowW: 'yavaş', heatAdd: '+ onlar',
    weakest: 'En zayıf sorular', thProblem: 'Soru', thTries: 'Deneme', practiceWeak: 'Zayıf noktaları çalış', recent: 'Son oyunlar', partial: 'yarım',
    notEnough: 'Henüz yeterli veri yok.', noFinished: 'Tamamlanmış oyun yok',
    gLanguage: 'Dil', langRow: 'Uygulama dili', langAuto: 'Otomatik',
    gRanges: 'Sayı aralıkları', addD: 'Çıkarma bunun tersidir (sonuç hep pozitif)', mulD: 'Bölme bunun tersidir (sonuç tam sayı)',
    preset: 'Hazır ayar', presetCustom: 'Özel aralıklar', savePreset: 'Mevcut aralıkları kaydet', save: 'Kaydet', presetName: 'Hazır ayar adı:', saved: 'Kaydedildi', del: 'Sil', myPreset: 'Senin hazır ayarın',
    p_std: 'Standart (2–100 · 2–12)', p_easy: 'Kolay (2–50 · 2–10)', p_tt: 'Çarpım tablosu (2–12)', p_as: 'Toplama & çıkarma', p_hard: 'Zor (10–999 · 2–20)',
    gGame: 'Oyun', inputMode: 'Cevap girişi', inputModeD: 'Otomatik: doğruyu yazınca geçer · Enter: onaylayarak', auto: 'Otomatik',
    clearOnWrong: 'Yanlışta temizle', clearOnWrongD: 'Hatalı cevapta kutuyu sıfırla',
    strict: 'Anında hata', strictD: 'Rakamlar cevaba gidemiyorsa hemen hata say',
    allowSkip: 'Atlamaya izin ver', allowSkipD: 'Tab ya da ⇥ ile geç, hata sayılır',
    countdown: 'Geri sayım', countdownD: 'Başlamadan önce 3-2-1',
    slowFactor: 'Yavaş soru eşiği', slowFactorD: 'Oyun medyanının kaç katı "yavaş" sayılır',
    survBonus: 'Hayatta Kal · doğru', survBonusD: 'Eklenen saniye', survPen: 'Hayatta Kal · hata', survPenD: 'Düşülen saniye',
    gLook: 'Görünüm', accent: 'Vurgu rengi', size: 'Soru boyutu', keypad: 'Ekran klavyesi', keypadD: 'Otomatik: dokunmatik ekranda açık', on: 'Açık', off: 'Kapalı',
    layout: 'Tuş düzeni', showTimer: 'Süreyi göster', showScore: 'Skoru göster', showProgress: 'İlerleme çubuğu', liveRateS: 'Canlı hız',
    gFeedback: 'Geri bildirim', sound: 'Ses', haptics: 'Titreşim', wake: 'Ekranı açık tut',
    gData: 'Veri', export: 'Dışa aktar', exportD: '{g} oyun · {f} farklı soru', download: 'İndir',
    import: 'İçe aktar', importD: 'Yedeği geri yükle', choose: 'Seç', importConfirm: '{n} oyun içe aktarılsın mı? Mevcut veri değişir.', imported: 'İçe aktarıldı', badFile: 'Geçersiz yedek dosyası',
    resetHist: 'Geçmişi sıfırla', resetHistD: 'Oyunlar silinir, ayarlar kalır', reset: 'Sıfırla', resetHistConfirm: 'Tüm oyun geçmişi ve istatistikler kalıcı olarak silinsin mi?', histCleared: 'Geçmiş silindi',
    resetSet: 'Varsayılan ayarlar', resetSetConfirm: 'Ayarlar varsayılana dönsün mü? Geçmiş korunur.',
    gApp: 'Uygulama', addHome: 'Ana ekrana ekle', addHomeStandalone: 'Uygulama olarak çalışıyor ✓', addHomeIOS: 'Safari → Paylaş → Ana Ekrana Ekle', addHomeOther: 'Tarayıcı menüsü → Uygulamayı yükle',
    shortcuts: 'Kısayollar', shortcutsD: 'Enter başla/tekrar · 1–8 mod · Esc duraklat · Tab atla · R yeniden · D hataları çalış',
    foot: 'çevrimdışı çalışır · veriler bu cihazda kalır', installed: 'Uygulama yüklendi',
  },
  en: {
    navPlay: 'Play', navStats: 'Stats', navSettings: 'Settings', install: 'Install',
    pause: 'Pause', skip: 'Skip', paused: 'Paused', resume: 'Resume', restart: 'Restart', finish: 'Finish & results', toMenu: 'Back to menu',
    start: 'Start', record: 'Best', todayBest: "Today's best", noRecord: 'none yet',
    optTime: 'Time', optQuestions: 'Questions', optStart: 'Starting time', optLimit: 'Time per problem', optOps: 'Operations',
    custom: 'Custom', customPrompt: 'Custom value ({u}):', rangeErr: 'Enter a number from 1 to 3600', needOneOp: 'Keep at least one operation on',
    hintKeys: 'Enter start · 1–8 mode · Esc pause · Tab skip',
    sec: 's', min: 'min', q: 'problems',
    m_timed: 'Classic', d_timed: 'Most correct answers before time runs out',
    m_sprint: 'Sprint', d_sprint: 'Solve a set number of problems as fast as you can',
    m_survival: 'Survival', d_survival: 'Correct answers add time, mistakes take it away',
    m_sudden: 'Sudden Death', d_sudden: 'One mistake and it is over',
    m_chain: 'Chain', d_chain: 'Each answer starts the next problem',
    m_daily: 'Daily', d_daily: "Today's fixed set, 60 seconds",
    m_zen: 'Zen', d_zen: 'No clock, just practice',
    m_drill: 'Weak Spots', d_drill: 'Your slowest and most-missed problems',
    op_add: 'Addition', op_sub: 'Subtraction', op_mul: 'Multiplication', op_div: 'Division',
    liveRate: '{r}/min · last {t}s', needGames: 'Play a few games first — weak spots come from your history', saveFail: 'Could not save: storage may be full',
    scoreCorrect: 'correct', scoreSeconds: 'seconds', firstScore: 'First score', newRecord: 'New best · previous {p}', behindBest: 'Best {p} · {d}',
    secBehind: '+{d}s', fewer: '{d} short', pausedNoRecord: 'Paused · not counted', incomplete: 'Not finished',
    tCorrect: 'correct', tWrong: 'mistakes', tRate: 'per min', tAvg: 'avg s', tFirst: 'first try', tSkips: 'skipped', tMedian: 'median s', tFastest: 'fastest s',
    analysis: 'Analysis', review: 'Mistakes & slow ones', slowNote: 'slow > {t}s', noReview: 'No mistakes or slow spots.',
    details: 'Details', perOp: 'By operation', thOp: 'Operation', thN: 'Qs', thAvg: 'Avg s', thMiss: 'Miss',
    allProblems: 'All problems ({n})', skipped: 'skipped', nMiss: '{n} miss', slow: 'slow',
    again: 'Play again', practice: 'Practice these', copy: 'Copy result', copied: 'Copied', menu: 'Menu',
    noPractice: 'Nothing to practice', reviewLabel: 'Mistake review',
    insSlowOp: '<b>{a}</b> is your slowest operation ({t}s), {x}× slower than {b}.',
    insMissOp: 'Most mistakes were in <b>{a}</b> ({m} of {n}).',
    insLongest: 'Longest stall: <b>{p}</b> ({t}s).',
    insFatigue: 'You slowed down in the second half ({a} → {b}s). Short games build stamina.',
    insWarm: 'You sped up as the game went on ({a} → {b}s).',
    insTrend: '<b>{d}%</b> compared with your last {n} games.',
    insClean: 'Flawless. Next step: widen the ranges or shorten the time.',
    insKnockout: 'Knocked out on <b>{p}</b>.', insTimeout: 'Ran out of time on <b>{p}</b>.',
    noData: 'No data yet', noDataSub: 'Play a few games and your progress, weak spots and records will show up here.',
    sGames: 'games', sSolved: 'solved', sAcc: 'right first try', sStreak: 'day streak',
    progress: 'Progress', chartInfo: '{n} games · best {b}', chartDelta: ' · {d} vs first 5', gamesBest: '{n} games · best {b}',
    opSpeed: 'Speed by operation', last40: 'last 40 games', heatmap: 'Heatmap', heatNote: 'red edge = mistakes', fast: 'fast', slowW: 'slow', heatAdd: '+ tens',
    weakest: 'Weakest problems', thProblem: 'Problem', thTries: 'Tries', practiceWeak: 'Practice weak spots', recent: 'Recent games', partial: 'partial',
    notEnough: 'Not enough data yet.', noFinished: 'No finished games',
    gLanguage: 'Language', langRow: 'App language', langAuto: 'Auto',
    gRanges: 'Number ranges', addD: 'Subtraction is the reverse (always positive)', mulD: 'Division is the reverse (whole-number answers)',
    preset: 'Preset', presetCustom: 'Custom ranges', savePreset: 'Save current ranges', save: 'Save', presetName: 'Preset name:', saved: 'Saved', del: 'Delete', myPreset: 'Your preset',
    p_std: 'Standard (2–100 · 2–12)', p_easy: 'Easy (2–50 · 2–10)', p_tt: 'Times tables (2–12)', p_as: 'Addition & subtraction', p_hard: 'Hard (10–999 · 2–20)',
    gGame: 'Game', inputMode: 'Answer input', inputModeD: 'Auto: advances when correct · Enter: confirm each answer', auto: 'Auto',
    clearOnWrong: 'Clear on mistake', clearOnWrongD: 'Empty the box after a wrong answer',
    strict: 'Instant mistakes', strictD: "Count a mistake as soon as the digits can't reach the answer",
    allowSkip: 'Allow skipping', allowSkipD: 'Pass with Tab or ⇥, counts as a mistake',
    countdown: 'Countdown', countdownD: '3-2-1 before starting',
    slowFactor: 'Slow threshold', slowFactorD: 'Multiple of the game median that counts as slow',
    survBonus: 'Survival · correct', survBonusD: 'Seconds added', survPen: 'Survival · mistake', survPenD: 'Seconds removed',
    gLook: 'Appearance', accent: 'Accent color', size: 'Problem size', keypad: 'On-screen keypad', keypadD: 'Auto: on for touch screens', on: 'On', off: 'Off',
    layout: 'Key layout', showTimer: 'Show timer', showScore: 'Show score', showProgress: 'Progress bar', liveRateS: 'Live speed',
    gFeedback: 'Feedback', sound: 'Sound', haptics: 'Vibration', wake: 'Keep screen on',
    gData: 'Data', export: 'Export', exportD: '{g} games · {f} distinct problems', download: 'Download',
    import: 'Import', importD: 'Restore a backup', choose: 'Choose', importConfirm: 'Import {n} games? Current data will be replaced.', imported: 'Imported', badFile: 'Invalid backup file',
    resetHist: 'Reset history', resetHistD: 'Games are deleted, settings stay', reset: 'Reset', resetHistConfirm: 'Permanently delete all game history and stats?', histCleared: 'History cleared',
    resetSet: 'Default settings', resetSetConfirm: 'Restore default settings? History is kept.',
    gApp: 'App', addHome: 'Add to home screen', addHomeStandalone: 'Running as an app ✓', addHomeIOS: 'Safari → Share → Add to Home Screen', addHomeOther: 'Browser menu → Install app',
    shortcuts: 'Shortcuts', shortcutsD: 'Enter start/again · 1–8 mode · Esc pause · Tab skip · R restart · D practice mistakes',
    foot: 'works offline · data stays on this device', installed: 'App installed',
  },
};
let LANG = 'tr';
function t(k, v) {
  let s = (I18N[LANG] && I18N[LANG][k]) ?? I18N.tr[k] ?? k;
  if (v) for (const [a, b] of Object.entries(v)) s = s.split(`{${a}}`).join(b);
  return s;
}
const locale = () => (LANG === 'tr' ? 'tr-TR' : 'en-GB');

/* ---------- Constants ---------- */
const OPS = { add: '+', sub: '−', mul: '×', div: '÷' };
const OP_KEYS = ['add', 'sub', 'mul', 'div'];
const opName = (k) => t(`op_${k}`);

const ICONS = {
  timed: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 3h4"/>',
  sprint: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  survival: '<path d="M12 20s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.4C19 15.7 12 20 12 20z"/>',
  sudden: '<path d="M12 4 3 19.5h18z"/><path d="M12 10v4.5M12 17.2v.1"/>',
  chain: '<path d="M10 14a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 0 0 5.7 5.7l1-1"/>',
  daily: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M9 3.5v4M15 3.5v4"/>',
  zen: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.2 6.2 0 0 0 10 10z"/>',
  drill: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
};
const svg = (id) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg>`;

// param: settings key; unit: sec|q; lower: lower score is better
const MODES = {
  timed:    { param: 'duration',      unit: 'sec', options: [30, 60, 120, 300], lower: false, opt: 'optTime' },
  sprint:   { param: 'sprintCount',   unit: 'q',   options: [10, 20, 30, 50],   lower: true,  opt: 'optQuestions' },
  survival: { param: 'survivalStart', unit: 'sec', options: [10, 20, 30, 60],   lower: false, opt: 'optStart' },
  sudden:   { param: 'suddenLimit',   unit: 'sec', options: [0, 10, 5, 3],      lower: false, opt: 'optLimit' },
  chain:    { param: 'chainDuration', unit: 'sec', options: [30, 60, 120, 300], lower: false, opt: 'optTime' },
  daily:    { param: null,            unit: 'sec', options: [],                 lower: false },
  zen:      { param: null,            unit: '',    options: [],                 lower: false },
  drill:    { param: 'drillCount',    unit: 'q',   options: [10, 20, 40],       lower: true,  opt: 'optQuestions' },
};
const MODE_KEYS = Object.keys(MODES);
const DAILY_SECONDS = 60;

const BUILTIN_PRESETS = [
  { id: 'std',  ops: { add: { on: true, a: [2, 100], b: [2, 100] }, sub: { on: true }, mul: { on: true, a: [2, 12], b: [2, 100] }, div: { on: true } } },
  { id: 'easy', ops: { add: { on: true, a: [2, 50], b: [2, 50] }, sub: { on: true }, mul: { on: true, a: [2, 10], b: [2, 10] }, div: { on: true } } },
  { id: 'tt',   ops: { add: { on: false, a: [2, 100], b: [2, 100] }, sub: { on: false }, mul: { on: true, a: [2, 12], b: [2, 12] }, div: { on: true } } },
  { id: 'as',   ops: { add: { on: true, a: [2, 100], b: [2, 100] }, sub: { on: true }, mul: { on: false, a: [2, 12], b: [2, 100] }, div: { on: false } } },
  { id: 'hard', ops: { add: { on: true, a: [10, 999], b: [10, 999] }, sub: { on: true }, mul: { on: true, a: [2, 20], b: [10, 200] }, div: { on: true } } },
];
const presetName = (p) => p.name || t(`p_${p.id}`);

const ACCENTS = [
  { id: 'white', c: '#f2f2f2', ink: '#000' },
  { id: 'mint', c: '#7cf2c4', ink: '#03140d' },
  { id: 'sky', c: '#7cc4ff', ink: '#021220' },
  { id: 'amber', c: '#ffc56b', ink: '#1d1100' },
  { id: 'rose', c: '#ff8fab', ink: '#22030c' },
  { id: 'violet', c: '#b89cff', ink: '#0f0524' },
];

const DEFAULT_SETTINGS = {
  lang: 'auto', mode: 'timed',
  duration: 120, sprintCount: 30, survivalStart: 20, suddenLimit: 0, chainDuration: 60, drillCount: 20,
  survivalBonus: 3, survivalPenalty: 5,
  ops: structuredClone(BUILTIN_PRESETS[0].ops),
  inputMode: 'auto', clearOnWrong: true, strictPrefix: false, allowSkip: true, countdown: true, slowFactor: 1.8,
  keypad: 'auto', keypadLayout: 'phone',
  showTimer: true, showScore: true, showProgress: true, showLiveRate: true,
  sound: false, haptics: true, wakeLock: true, accent: 'white', size: 'm',
};

/* ---------- Storage ---------- */
const KEY = 'orionsmath.v1';
let S, DB;
function load() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { raw = null; }
  const d = raw || {};
  S = Object.assign(structuredClone(DEFAULT_SETTINGS), d.settings || {});
  S.ops = Object.assign(structuredClone(DEFAULT_SETTINGS.ops), S.ops || {});
  if (!MODES[S.mode]) S.mode = 'timed';
  DB = { history: d.history || [], facts: d.facts || {}, presets: d.presets || [] };
  LANG = S.lang === 'auto' ? ((navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en') : S.lang;
}
let saveTimer = null;
function save(now = false) {
  const write = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ settings: S, history: DB.history, facts: DB.facts, presets: DB.presets })); }
    catch { toast(t('saveFail')); }
  };
  clearTimeout(saveTimer);
  if (now) write(); else saveTimer = setTimeout(write, 150);
}

/* ---------- Random ---------- */
function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
const hashStr = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rint = (R, a, b) => a + Math.floor(R() * (b - a + 1));
const rr = (R, r) => rint(R, Math.min(r[0], r[1]), Math.max(r[0], r[1]));

/* ---------- Problems ---------- */
function makeProblem(op, x, y) {
  const ans = op === 'add' ? x + y : op === 'sub' ? x - y : op === 'mul' ? x * y : x / y;
  return { op, x, y, ans, str: String(ans) };
}
function factKey(p) {
  const comm = p.op === 'add' || p.op === 'mul';
  const [a, b] = comm ? [Math.min(p.x, p.y), Math.max(p.x, p.y)] : [p.x, p.y];
  return `${p.op}:${a},${b}`;
}
const ptext = (p) => `${p.x} ${OPS[p.op]} ${p.y}`;

function genProblem(ops, R = Math.random) {
  const on = OP_KEYS.filter((k) => ops[k].on);
  const op = on[Math.floor(R() * on.length)];
  const add = ops.add, mul = ops.mul;
  if (op === 'add') return makeProblem('add', rr(R, add.a), rr(R, add.b));
  if (op === 'sub') { const a = rr(R, add.a), b = rr(R, add.b); return makeProblem('sub', a + b, a); }
  if (op === 'mul') return makeProblem('mul', rr(R, mul.a), rr(R, mul.b));
  let a = rr(R, mul.a); if (a === 0) a = 1;
  return makeProblem('div', a * rr(R, mul.b), a);
}
// Chain: the previous answer becomes the first number of the next problem.
function genChain(prev, ops, R = Math.random) {
  if (!prev || prev.ans < 2 || prev.ans > 999) return genProblem(ops, R);
  const x = prev.ans;
  const on = OP_KEYS.filter((k) => ops[k].on).sort(() => R() - 0.5);
  for (const op of on) {
    if (op === 'add') return makeProblem('add', x, rr(R, ops.add.b));
    if (op === 'sub' && x >= 3) {
      const hi = Math.min(Math.max(ops.add.b[0], ops.add.b[1]), x - 1), lo = Math.min(Math.min(ops.add.b[0], ops.add.b[1]), hi);
      return makeProblem('sub', x, rint(R, Math.max(1, lo), hi));
    }
    if (op === 'mul' && x <= 25) return makeProblem('mul', x, rr(R, ops.mul.a));
    if (op === 'div') {
      const [lo, hi] = [Math.max(2, Math.min(...ops.mul.a)), Math.max(...ops.mul.a)];
      const ds = []; for (let d = lo; d <= hi; d++) if (x % d === 0 && x / d >= 2) ds.push(d);
      if (ds.length) return makeProblem('div', x, ds[Math.floor(R() * ds.length)]);
    }
  }
  return makeProblem('add', x, rr(R, ops.add.b));
}

function opsSig(ops) {
  const r = (o) => `${o.a.join('-')}x${o.b.join('-')}`;
  const parts = [];
  if (ops.add.on || ops.sub.on) parts.push(`${ops.add.on ? 'add' : ''}${ops.sub.on ? 'sub' : ''}${r(ops.add)}`);
  if (ops.mul.on || ops.div.on) parts.push(`${ops.mul.on ? 'mul' : ''}${ops.div.on ? 'div' : ''}${r(ops.mul)}`);
  return parts.join('|');
}
function configSig(mode = S.mode) {
  const m = MODES[mode];
  const p = m.param ? S[m.param] : '';
  if (mode === 'daily') return `daily:${todayKey()}`;
  if (mode === 'drill') return `drill:${p}`;
  if (mode === 'survival') return `survival:${p}:${S.survivalBonus}/${S.survivalPenalty}:${opsSig(S.ops)}`;
  return `${mode}:${p}:${opsSig(S.ops)}`;
}
function fmtParam(mode, v) {
  const m = MODES[mode];
  if (mode === 'sudden' && !v) return '∞';
  if (m.unit === 'sec') return v >= 60 && v % 60 === 0 ? `${v / 60} ${t('min')}` : `${v} ${t('sec')}`;
  return String(v);
}
function modeTitle(h) {
  const m = MODES[h.mode];
  if (h.mode === 'daily') return `${t('m_daily')} · ${h.sig.split(':')[1]}`;
  return `${t(`m_${h.mode}`)}${m.param && h.param != null ? ` · ${fmtParam(h.mode, h.param)}${m.unit === 'q' ? ' ' + t('q') : ''}` : ''}`;
}
function presetMatch() {
  const sig = opsSig(S.ops);
  return [...BUILTIN_PRESETS, ...DB.presets].find((p) => opsSig(p.ops) === sig);
}

/* ---------- Stats helpers ---------- */
function bestFor(sig) {
  const list = DB.history.filter((h) => h.sig === sig && !h.paused && !h.aborted && h.mode !== 'zen');
  if (!list.length) return null;
  const lower = MODES[list[0].mode].lower;
  return list.reduce((b, h) => (!b || (lower ? h.score < b.score : h.score > b.score) ? h : b), null);
}
const fmtScore = (h) => (!h ? '—' : MODES[h.mode].lower ? sec(h.score, 1) : String(h.score));
function factStats(f) {
  const n = f.r.length;
  return { n, t: avg(f.r.map((r) => r[0])), err: n ? f.r.filter((r) => r[1]).length / n : 0, total: f.n };
}
function opAverages() {
  const out = { add: [], sub: [], mul: [], div: [] };
  for (const f of Object.values(DB.facts)) for (const r of f.r) if (!r[1]) out[f.o].push(r[0]);
  const res = {}; for (const k of OP_KEYS) res[k] = avg(out[k]); return res;
}
function weakFacts(limit = 25) {
  const opAvg = opAverages();
  const list = [];
  for (const [key, f] of Object.entries(DB.facts)) {
    const st = factStats(f);
    if (!st.n) continue;
    const base = opAvg[f.o] || st.t || 1;
    const errSmooth = (st.err * st.n) / (st.n + 1.5);
    list.push({ key, f, ...st, weight: (st.t / base) * (1 + 2 * errSmooth) * (st.n === 1 ? 0.85 : 1) });
  }
  return list.sort((a, b) => b.weight - a.weight).slice(0, limit);
}

/* ---------- Audio / haptics / wake lock ---------- */
let actx = null;
function beep(freq, dur = 0.06, type = 'sine', vol = 0.06) {
  if (!S.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
  } catch { /* no audio */ }
}
const buzz = (ms) => { if (S.haptics && navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate(ms); } catch { } };
let wakeLock = null;
async function lockScreen(on) {
  try {
    if (on && S.wakeLock && 'wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; }
}

let toastT;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---------- Appearance & language ---------- */
function applyAppearance() {
  const a = ACCENTS.find((x) => x.id === S.accent) || ACCENTS[0];
  const st = document.documentElement.style;
  st.setProperty('--accent', a.c); st.setProperty('--accent-ink', a.ink);
  st.setProperty('--problem-size', { s: 'clamp(36px, 9vw, 76px)', m: 'clamp(44px, 11vw, 96px)', l: 'clamp(54px, 14vw, 120px)' }[S.size] || '');
}
function applyLang() {
  LANG = S.lang === 'auto' ? ((navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en') : S.lang;
  document.documentElement.lang = LANG;
  $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
}

/* ---------- Navigation ---------- */
let view = 'home';
function show(v) {
  view = v;
  $$('.view').forEach((el) => el.classList.toggle('active', el.id === `view-${v}`));
  $$('.nav [data-nav]').forEach((b) => b.classList.toggle('active', b.dataset.nav === v));
  document.body.classList.toggle('in-game', v === 'game');
  if (v === 'home') renderHome();
  if (v === 'stats') renderStats();
  if (v === 'settings') renderSettings();
  if (v !== 'game') window.scrollTo(0, 0);
}

/* ---------- Home ---------- */
function renderHome() {
  const mode = S.mode, m = MODES[mode];
  const best = mode === 'zen' ? null : bestFor(configSig());
  const fixedOps = mode === 'daily' || mode === 'drill';

  let paramRow = '';
  if (m.param) {
    const cur = S[m.param];
    const custom = !m.options.includes(cur);
    paramRow = `<div class="opt-row"><span class="opt-label">${t(m.opt)}</span><div class="seg" id="paramSeg">
      ${m.options.map((o) => `<button data-v="${o}" class="${o === cur ? 'active' : ''}">${fmtParam(mode, o)}</button>`).join('')}
      <button data-v="custom" class="${custom ? 'active' : ''}">${custom ? fmtParam(mode, cur) : t('custom')}</button></div></div>`;
  }
  const opsRow = fixedOps ? '' : `<div class="opt-row"><span class="opt-label">${t('optOps')}</span><div class="seg ops" id="opSeg">
    ${OP_KEYS.map((k) => `<button data-op="${k}" class="${S.ops[k].on ? 'active' : ''}" title="${opName(k)}">${OPS[k]}</button>`).join('')}</div></div>`;

  $('#home').innerHTML = `
    <div class="hero">
      <div class="hero-mode">${t(`m_${mode}`)}</div>
      <div class="hero-desc">${t(`d_${mode}`)}</div>
      ${mode === 'zen' ? '' : `<div class="hero-pb">${t(mode === 'daily' ? 'todayBest' : 'record')} ${best ? `<b>${fmtScore(best)}${m.lower ? ' ' + t('sec') : ''}</b>` : `<span>${t('noRecord')}</span>`}</div>`}
    </div>
    <div class="modes">${MODE_KEYS.map((k) => `<button class="mode ${k === mode ? 'active' : ''}" data-mode="${k}" title="${t(`d_${k}`)}">${svg(k)}<span>${t(`m_${k}`)}</span></button>`).join('')}</div>
    <div class="opts">${paramRow}${opsRow}</div>
    <button class="primary start" id="startBtn">${t('start')} <kbd>Enter</kbd></button>
    <p class="hint">${t('hintKeys')}</p>`;

  $$('.mode').forEach((b) => b.onclick = () => { S.mode = b.dataset.mode; save(); renderHome(); });
  $$('#paramSeg button').forEach((b) => b.onclick = () => {
    let v = b.dataset.v;
    if (v === 'custom') {
      const inp = prompt(t('customPrompt', { u: m.unit === 'q' ? t('q') : t('sec') }), String(S[m.param]));
      if (inp == null) return;
      v = parseInt(inp, 10);
      if (!Number.isFinite(v) || v < 1 || v > 3600) { toast(t('rangeErr')); return; }
    }
    S[m.param] = +v; save(); renderHome();
  });
  $$('#opSeg button').forEach((b) => b.onclick = () => {
    const k = b.dataset.op;
    if (S.ops[k].on && OP_KEYS.filter((x) => S.ops[x].on).length === 1) { toast(t('needOneOp')); return; }
    S.ops[k].on = !S.ops[k].on; save(); renderHome();
  });
  $('#startBtn').onclick = () => startGame();
}

/* ---------- Keypad ---------- */
function keypadVisible() {
  if (S.keypad === 'on') return true;
  if (S.keypad === 'off') return false;
  return matchMedia('(pointer: coarse)').matches;
}
function renderKeypad() {
  const kp = $('#keypad');
  kp.hidden = !keypadVisible();
  const digits = S.keypadLayout === 'calc' ? '789456123' : '123456789';
  const last = S.inputMode === 'enter'
    ? [['Backspace', '⌫', 'fn'], ['0', '0', ''], ['Enter', '↵', 'ok']]
    : [['Clear', 'C', 'fn'], ['0', '0', ''], ['Backspace', '⌫', 'fn']];
  kp.innerHTML = [...digits].map((d) => `<button data-k="${d}">${d}</button>`).join('') + last.map(([k, l, c]) => `<button data-k="${k}" class="${c}">${l}</button>`).join('');
  $$('button', kp).forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); onKey(b.dataset.k); flashKey(b); }));
}
function flashKey(b) { b.classList.add('pressed'); setTimeout(() => b.classList.remove('pressed'), 90); }

/* ---------- Game ---------- */
let G = null, lastOpts = null;
const now = () => performance.now();
const buildPool = (src) => src.map((s) => ({ p: makeProblem(s.op, s.x, s.y), w: s.w || 1 }));
function drawFromPool(pool, last) {
  const cand = pool.length > 1 && last ? pool.filter((e) => factKey(e.p) !== factKey(last)) : pool;
  let r = Math.random() * cand.reduce((s, e) => s + e.w, 0);
  for (const e of cand) { r -= e.w; if (r <= 0) return { ...e.p }; }
  return { ...cand[cand.length - 1].p };
}

function startGame(opts = {}) {
  const mode = opts.mode || S.mode;
  let pool = opts.pool || null;
  if (mode === 'drill' && !pool) {
    const wf = weakFacts(25);
    if (wf.length < 4) { toast(t('needGames')); return; }
    pool = buildPool(wf.map((w) => ({ op: w.f.o, x: w.f.x, y: w.f.y, w: w.weight })));
  }
  lastOpts = opts.pool ? { ...opts, mode } : { mode };
  const m = MODES[mode];
  const daily = mode === 'daily';
  G = {
    mode, pool, opts,
    param: daily ? DAILY_SECONDS : m.param ? S[m.param] : null,
    sig: opts.sig || configSig(mode),
    ops: daily ? structuredClone(BUILTIN_PRESETS[0].ops) : structuredClone(S.ops),
    R: daily ? mulberry32(hashStr('orionsmath-' + todayKey())) : Math.random,
    target: mode === 'sprint' ? S.sprintCount : mode === 'drill' ? (opts.count || S.drillCount) : null,
    problems: [], cur: null, buf: '', curMiss: 0, curStart: 0,
    correct: 0, misses: 0, skips: 0, endNote: null,
    started: false, ended: false, paused: false, everPaused: false, t0: 0, pauseAt: 0, pausedMs: 0,
    bonus: S.survivalBonus, penalty: S.survivalPenalty,
  };
  show('game');
  renderKeypad();
  $('#hudTimer').hidden = !S.showTimer;
  $('#hudScore').hidden = !S.showScore;
  $('.progress').style.visibility = S.showProgress && mode !== 'zen' && !(mode === 'sudden' && !G.param) ? 'visible' : 'hidden';
  $('#skipBtn').style.visibility = S.allowSkip ? 'visible' : 'hidden';
  $('#pauseOverlay').hidden = true;
  $('#problem').textContent = '';
  $('#subHud').textContent = '';
  setAnswer('');
  updateHud();
  lockScreen(true);
  if (S.countdown) runCountdown(begin); else begin();
}
function runCountdown(done) {
  const ov = $('#countdown'), n = $('#countNum');
  let c = 3; ov.hidden = false; n.textContent = c; beep(520);
  const g = G;
  const step = () => {
    if (G !== g || g.ended) { ov.hidden = true; return; }
    c--;
    if (c === 0) { ov.hidden = true; done(); return; }
    n.textContent = c; n.style.animation = 'none'; void n.offsetWidth; n.style.animation = ''; beep(520);
    g.cdTimer = setTimeout(step, 650);
  };
  g.cdTimer = setTimeout(step, 650);
}
function begin() {
  if (!G) return;
  G.started = true; G.t0 = now();
  beep(880, 0.08);
  nextProblem();
  requestAnimationFrame(tick);
}
function elapsed() {
  if (!G) return 0;
  const end = G.paused ? G.pauseAt : G.ended ? G.endAt : now();
  return end - G.t0 - G.pausedMs;
}
function remaining() {
  const e = elapsed();
  if (G.mode === 'timed' || G.mode === 'daily' || G.mode === 'chain') return G.param * 1000 - e;
  if (G.mode === 'survival') return (G.param + G.bonus * G.correct - G.penalty * (G.misses + G.skips)) * 1000 - e;
  return null;
}
function nextProblem() {
  const last = G.cur;
  let p;
  if (G.pool) p = drawFromPool(G.pool, last);
  else if (G.mode === 'chain') p = genChain(last, G.ops, G.R);
  else for (let i = 0; i < 6; i++) { p = genProblem(G.ops, G.R); if (!last || ptext(p) !== ptext(last)) break; }
  G.cur = p; G.buf = ''; G.curMiss = 0; G.curStart = now(); G.curRecorded = false;
  const el = $('#problem');
  el.textContent = ptext(p);
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  setAnswer('');
}
function setAnswer(txt, cls) {
  const a = $('#answer');
  a.innerHTML = `${esc(txt)}<span class="caret"></span>`;
  a.classList.remove('wrong');
  if (cls) { void a.offsetWidth; a.classList.add(cls); }
}
function record(skip) {
  G.curRecorded = true;
  G.problems.push({ op: G.cur.op, x: G.cur.x, y: G.cur.y, t: Math.round(now() - G.curStart), miss: G.curMiss, skip });
}
function onCorrect() {
  record(false);
  G.correct++;
  beep(660 + Math.min(G.correct, 40) * 8, 0.05);
  buzz(8);
  updateHud();
  if (G.target && G.correct >= G.target) { endGame(); return; }
  nextProblem();
}
function onWrong() {
  G.curMiss++; G.misses++;
  beep(180, 0.12, 'square', 0.04);
  buzz([30, 40, 30]);
  if (G.mode === 'sudden') { record(false); G.endNote = t('insKnockout', { p: `${ptext(G.cur)} = ${G.cur.ans}` }); endGame(); return; }
  if (S.clearOnWrong) G.buf = '';
  setAnswer(G.buf, 'wrong');
  updateHud();
}
function onSkip() {
  if (!S.allowSkip || !G || !G.started || G.ended || G.paused) return;
  record(true);
  G.skips++;
  if (G.mode === 'sudden') { G.endNote = t('insKnockout', { p: `${ptext(G.cur)} = ${G.cur.ans}` }); endGame(); return; }
  beep(300, 0.06, 'triangle');
  $('#subHud').textContent = `${ptext(G.cur)} = ${G.cur.ans}`;
  updateHud();
  nextProblem();
}
function onKey(k) {
  if (!G || view !== 'game') return;
  if (k === 'Escape') { togglePause(); return; }
  if (!G.started || G.ended || G.paused) return;
  const ans = G.cur.str;
  if (/^[0-9]$/.test(k)) { if (G.buf.length >= 9) return; G.buf += k; }
  else if (k === 'Backspace') { G.buf = G.buf.slice(0, -1); setAnswer(G.buf); return; }
  else if (k === 'Clear') { G.buf = ''; setAnswer(''); return; }
  else if (k === 'Enter') { if (S.inputMode !== 'enter' || !G.buf) return; if (G.buf === ans) onCorrect(); else onWrong(); return; }
  else if (k === 'Skip') { onSkip(); return; }
  else return;

  if (S.inputMode === 'auto') {
    if (G.buf === ans) { onCorrect(); return; }
    if (G.buf.length === ans.length || (S.strictPrefix && !ans.startsWith(G.buf))) { onWrong(); return; }
  } else if (S.strictPrefix && !ans.startsWith(G.buf)) { onWrong(); return; }
  setAnswer(G.buf);
}
function updateHud() {
  if (!G) return;
  const rem = remaining();
  const timer = $('#hudTimer');
  if (rem != null) { timer.textContent = fmtClock(rem); timer.classList.toggle('low', rem < 10000 && G.started); }
  else timer.textContent = fmtElapsed(G.started ? elapsed() : 0);
  $('#hudScore').textContent = G.target ? `${G.correct}/${G.target}` : String(G.correct);
  let prog = 0;
  if (rem != null && G.mode !== 'survival') prog = 1 - rem / (G.param * 1000);
  else if (G.mode === 'survival') prog = clamp(rem / ((G.param + 30) * 1000), 0, 1);
  else if (G.target) prog = G.correct / G.target;
  else if (G.mode === 'sudden' && G.param && G.started && !G.paused) prog = 1 - (now() - G.curStart) / (G.param * 1000);
  $('#progressBar').style.width = `${clamp(prog, 0, 1) * 100}%`;
  const lastP = G.problems.at(-1);
  if (S.showLiveRate && G.started && G.correct > 0 && lastP && !lastP.skip)
    $('#subHud').textContent = t('liveRate', { r: (G.correct / (elapsed() / 60000)).toFixed(1), t: sec(lastP.t, 2) });
}
function tick() {
  if (!G || G.ended || !G.started) return;
  if (!G.paused) {
    updateHud();
    const rem = remaining();
    if (rem != null && rem <= 0) { endGame(); return; }
    if (G.mode === 'sudden' && G.param && now() - G.curStart > G.param * 1000) {
      G.curMiss++; G.misses++; record(false);
      G.endNote = t('insTimeout', { p: `${ptext(G.cur)} = ${G.cur.ans}` });
      endGame(); return;
    }
  }
  requestAnimationFrame(tick);
}
function togglePause(force) {
  if (!G || !G.started || G.ended) return;
  const want = force != null ? force : !G.paused;
  if (want === G.paused) return;
  if (want) { G.paused = true; G.everPaused = true; G.pauseAt = now(); $('#pauseOverlay').hidden = false; }
  else { const d = now() - G.pauseAt; G.pausedMs += d; G.curStart += d; G.paused = false; $('#pauseOverlay').hidden = true; }
}
function stopGame() { if (G) { clearTimeout(G.cdTimer); G.ended = true; } G = null; $('#countdown').hidden = true; lockScreen(false); }
function quitGame() { stopGame(); show('home'); }
function restartGame() { const o = G ? { ...G.opts, mode: G.mode, pool: G.pool } : {}; stopGame(); startGame(o); }

function endGame(aborted = false) {
  if (!G || G.ended) return;
  if (G.paused) { G.pausedMs += now() - G.pauseAt; G.paused = false; }
  // keep mistakes made on the problem that was on screen when the game ended
  if (G.started && G.cur && G.curMiss && !G.curRecorded) record(true);
  G.ended = true; G.endAt = now();
  lockScreen(false);
  $('#pauseOverlay').hidden = true;
  beep(440, 0.2, 'triangle'); buzz(60);
  const e = Math.round(elapsed());
  const m = MODES[G.mode];
  const sess = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    date: Date.now(), mode: G.mode, param: G.param, sig: G.sig, label: G.opts.label || null,
    score: m.lower ? e : G.correct, elapsed: e, correct: G.correct, misses: G.misses, skips: G.skips,
    paused: G.everPaused, aborted: !!(aborted || (G.target && G.correct < G.target)), custom: !!G.opts.sig, note: G.endNote,
    p: G.problems.map((p) => [OP_KEYS.indexOf(p.op), p.x, p.y, p.t, p.miss, p.skip ? 1 : 0]),
  };
  const prevBest = bestFor(sess.sig);
  if (G.problems.length) {
    DB.history.push(sess);
    if (DB.history.length > 400) DB.history.splice(0, DB.history.length - 400);
    for (const p of G.problems) {
      const k = factKey(p);
      const f = DB.facts[k] || (DB.facts[k] = { o: p.op, x: p.x, y: p.y, n: 0, r: [] });
      f.n++; f.r.push([p.t, p.miss || p.skip ? 1 : 0]);
      if (f.r.length > 8) f.r.shift();
    }
    save(true);
  }
  G = null;
  renderResults(sess, prevBest);
  show('results');
}

/* ---------- Results ---------- */
let lastSession = null;
const decodeProblems = (s) => s.p.map(([o, x, y, tt, miss, skip]) => ({ op: OP_KEYS[o], x, y, t: tt, miss, skip: !!skip, ans: makeProblem(OP_KEYS[o], x, y).ans }));

function renderResults(sess, prevBest, fromHistory = false) {
  lastSession = sess;
  const m = MODES[sess.mode];
  const ps = decodeProblems(sess);
  const solved = ps.filter((p) => !p.skip && !(sess.mode === 'sudden' && p.miss && p === ps.at(-1)));
  const times = solved.map((p) => p.t);
  const med = median(times);
  const slowT = Math.max(med * S.slowFactor, 1500);
  const acc = ps.length ? ps.filter((p) => !p.skip && !p.miss).length / ps.length : 0;
  const qpm = sess.elapsed ? sess.correct / (sess.elapsed / 60000) : 0;

  let badge = '';
  if (sess.aborted) badge = `<span class="badge soft">${t('incomplete')}</span>`;
  else if (sess.mode !== 'zen' && !fromHistory) {
    if (sess.paused) badge = `<span class="badge soft">${t('pausedNoRecord')}</span>`;
    else if (!prevBest) badge = `<span class="badge">${t('firstScore')}</span>`;
    else if (m.lower ? sess.score < prevBest.score : sess.score > prevBest.score) badge = `<span class="badge">${t('newRecord', { p: fmtScore(prevBest) })}</span>`;
    else badge = `<span class="badge soft">${t('behindBest', { p: fmtScore(prevBest), d: m.lower ? t('secBehind', { d: sec(sess.score - prevBest.score, 1) }) : t('fewer', { d: prevBest.score - sess.score }) })}</span>`;
  }

  const perOp = OP_KEYS.map((k) => {
    const list = ps.filter((p) => p.op === k);
    if (!list.length) return null;
    return { k, n: list.length, t: avg(list.filter((p) => !p.skip).map((p) => p.t)), miss: list.reduce((s, p) => s + p.miss + (p.skip ? 1 : 0), 0) };
  }).filter(Boolean);

  const ins = [];
  if (sess.note) ins.push(sess.note);
  if (perOp.length > 1) {
    const timed = perOp.filter((o) => o.t).sort((a, b) => b.t - a.t);
    const [sl, fa] = [timed[0], timed.at(-1)];
    if (sl && fa && sl.k !== fa.k && sl.t > fa.t * 1.4)
      ins.push(t('insSlowOp', { a: opName(sl.k), t: sec(sl.t), b: opName(fa.k).toLocaleLowerCase(locale()), x: (sl.t / fa.t).toFixed(1) }));
    const worst = [...perOp].sort((a, b) => b.miss / b.n - a.miss / a.n)[0];
    if (worst && worst.miss >= 2) ins.push(t('insMissOp', { a: opName(worst.k).toLocaleLowerCase(locale()), m: worst.miss, n: worst.n }));
  }
  const slowList = solved.filter((p) => p.t > slowT).sort((a, b) => b.t - a.t);
  if (slowList[0]) ins.push(t('insLongest', { p: `${ptext(slowList[0])} = ${slowList[0].ans}`, t: sec(slowList[0].t, 1) }));
  if (times.length >= 10) {
    const h = Math.floor(times.length / 2), a1 = avg(times.slice(0, h)), a2 = avg(times.slice(h));
    if (a2 > a1 * 1.2) ins.push(t('insFatigue', { a: sec(a1), b: sec(a2) }));
    else if (a2 < a1 * 0.85) ins.push(t('insWarm', { a: sec(a1), b: sec(a2) }));
  }
  const prev = DB.history.filter((h) => h.sig === sess.sig && h.id !== sess.id && !h.aborted).slice(-5);
  if (prev.length >= 2 && sess.mode !== 'zen' && !sess.aborted) {
    const pa = avg(prev.map((h) => h.score));
    const diff = m.lower ? (pa - sess.score) / pa : (sess.score - pa) / (pa || 1);
    ins.push(t('insTrend', { n: prev.length, d: `${diff >= 0 ? '+' : ''}${(diff * 100).toFixed(0)}` }));
  }
  if (sess.misses === 0 && sess.skips === 0 && solved.length >= 10) ins.push(t('insClean'));

  const reviewList = [...ps.filter((p) => p.miss || p.skip), ...slowList.filter((p) => !p.miss)].slice(0, 30);
  const row = (p) => {
    const slow = !p.skip && p.t > slowT;
    const tags = (p.skip && !p.miss ? `<span class="tag">${t('skipped')}</span>` : '') + (p.miss ? `<span class="tag bad">${t('nMiss', { n: p.miss })}</span>` : '') + (slow ? `<span class="tag warn">${t('slow')}</span>` : '');
    return `<div class="prow ${p.miss ? 'miss' : ''} ${p.skip ? 'skip' : ''} ${slow ? 'slow' : ''}"><span>${ptext(p)} = <b>${p.ans}</b></span><span>${tags}</span><span class="p-t">${sec(p.t, 2)}s</span></div>`;
  };
  const scoreVal = sess.mode === 'zen' ? sess.correct : m.lower ? sec(sess.score, 2) : sess.score;
  const scoreLbl = m.lower ? t('scoreSeconds') : t('scoreCorrect');
  const d = new Date(sess.date);

  $('#results').innerHTML = `
    <div class="res-head">
      <div class="res-mode">${esc(sess.label || modeTitle(sess))} · ${d.toLocaleDateString(locale())} ${d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}</div>
      <div class="res-score">${scoreVal}</div>
      <div class="res-score-label">${scoreLbl}</div>
      ${badge}
    </div>
    <div class="tiles">
      <div class="tile"><div class="t-val good">${sess.correct}</div><div class="t-lbl">${t('tCorrect')}</div></div>
      <div class="tile"><div class="t-val ${sess.misses + sess.skips ? 'bad' : ''}">${sess.misses + sess.skips}</div><div class="t-lbl">${t('tWrong')}</div></div>
      <div class="tile"><div class="t-val">${qpm.toFixed(1)}</div><div class="t-lbl">${t('tRate')}</div></div>
      <div class="tile"><div class="t-val">${times.length ? sec(avg(times)) : '—'}</div><div class="t-lbl">${t('tAvg')}</div></div>
    </div>
    ${ins.length ? `<div class="card"><h3>${t('analysis')}</h3>${ins.map((x) => `<div class="insight"><span>${x}</span></div>`).join('')}</div>` : ''}
    <div class="card"><h3>${t('review')} <span class="note">${t('slowNote', { t: sec(slowT, 1) })}</span></h3>
      ${reviewList.length ? `<div class="plist">${reviewList.map(row).join('')}</div>` : `<div class="muted">${t('noReview')}</div>`}
    </div>
    ${ps.length ? `<div class="card"><details><summary>${t('details')}</summary>
      <div class="tiles" style="margin-top:0;grid-template-columns:repeat(4,1fr)">
        <div class="tile" style="background:var(--s2)"><div class="t-val">${(acc * 100).toFixed(0)}%</div><div class="t-lbl">${t('tFirst')}</div></div>
        <div class="tile" style="background:var(--s2)"><div class="t-val">${sess.skips}</div><div class="t-lbl">${t('tSkips')}</div></div>
        <div class="tile" style="background:var(--s2)"><div class="t-val">${times.length ? sec(med) : '—'}</div><div class="t-lbl">${t('tMedian')}</div></div>
        <div class="tile" style="background:var(--s2)"><div class="t-val">${times.length ? sec(Math.min(...times)) : '—'}</div><div class="t-lbl">${t('tFastest')}</div></div>
      </div>
      <div style="margin-top:14px"><table><tr><th>${t('thOp')}</th><th class="num">${t('thN')}</th><th class="num">${t('thAvg')}</th><th class="num">${t('thMiss')}</th></tr>
        ${perOp.map((o) => `<tr><td>${OPS[o.k]}&nbsp; ${opName(o.k)}</td><td class="num">${o.n}</td><td class="num">${o.t ? sec(o.t) : '—'}</td><td class="num ${o.miss ? 'danger' : ''}">${o.miss}</td></tr>`).join('')}
      </table></div>
      <div class="section-title" style="margin-top:16px">${t('allProblems', { n: ps.length })}</div>
      <div class="plist">${ps.map(row).join('')}</div>
    </details></div>` : ''}
    <div class="actions">
      <button class="primary" id="rAgain">${t('again')} <kbd>Enter</kbd></button>
      <div class="row2">
        <button class="secondary" id="rDrill" ${reviewList.length ? '' : 'disabled'}>${t('practice')}</button>
        <button class="secondary" id="rHome">${t('menu')}</button>
      </div>
      <button class="ghost" id="rCopy">${t('copy')}</button>
    </div>`;
  $('#rAgain').onclick = replay;
  $('#rHome').onclick = () => show('home');
  $('#rDrill').onclick = () => drillSession(sess);
  $('#rCopy').onclick = () => {
    const txt = `OrionsMath · ${modeTitle(sess)}: ${scoreVal} ${scoreLbl} · ${qpm.toFixed(1)} ${t('tRate')} · ${sess.misses + sess.skips} ${t('tWrong')}`;
    navigator.clipboard?.writeText(txt).then(() => toast(t('copied')), () => toast(txt));
  };
}
function replay() {
  if (lastOpts) { if (!lastOpts.pool) { S.mode = lastOpts.mode; save(); } startGame({ ...lastOpts }); }
  else startGame();
}
function drillSession(sess) {
  const ps = decodeProblems(sess);
  const slowT = Math.max(median(ps.filter((p) => !p.skip).map((p) => p.t)) * S.slowFactor, 1500);
  const pick = ps.filter((p) => p.miss || p.skip || p.t > slowT);
  if (!pick.length) { toast(t('noPractice')); return; }
  const seen = new Map();
  for (const p of pick) { const k = factKey(p); const e = seen.get(k); if (e) e.w += 1; else seen.set(k, { op: p.op, x: p.x, y: p.y, w: 1 + (p.miss ? 1 : 0) }); }
  startGame({ mode: 'drill', pool: buildPool([...seen.values()]), sig: `drill:review:${sess.id}`, label: t('reviewLabel'), count: clamp(seen.size * 3, 6, 30) });
}

/* ---------- Stats ---------- */
let statsSig = null, heatOp = 'mul';
function renderStats() {
  const H = DB.history;
  const root = $('#stats');
  if (!H.length) { root.innerHTML = `<div class="empty"><strong>${t('noData')}</strong>${t('noDataSub')}</div>`; return; }
  const allP = H.flatMap((h) => h.p);
  const firstTry = allP.filter((p) => !p[4] && !p[5]).length;
  const days = new Set(H.map((h) => new Date(h.date).toDateString()));
  let streak = 0;
  { const d = new Date(); if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1); while (days.has(d.toDateString())) { streak++; d.setDate(d.getDate() - 1); } }

  const groups = {};
  for (const h of H) { if (h.custom || h.mode === 'zen') continue; (groups[h.sig] ||= []).push(h); }
  const sigs = Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length);
  if (!statsSig || !groups[statsSig]) statsSig = groups[configSig()] ? configSig() : sigs[0];

  const recent = H.slice(-40).flatMap((h) => h.p);
  const opRows = OP_KEYS.map((k, i) => {
    const l = recent.filter((p) => p[0] === i);
    if (!l.length) return null;
    return { k, n: l.length, t: avg(l.filter((p) => !p[5]).map((p) => p[3])), acc: l.filter((p) => !p[4] && !p[5]).length / l.length };
  }).filter(Boolean);
  const maxT = Math.max(...opRows.map((o) => o.t), 1);
  const weak = weakFacts(12);
  const fmtD = (ts) => new Date(ts).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });

  root.innerHTML = `
    <div class="tiles" style="margin-top:4px">
      <div class="tile"><div class="t-val">${H.length}</div><div class="t-lbl">${t('sGames')}</div></div>
      <div class="tile"><div class="t-val">${allP.filter((p) => !p[5]).length}</div><div class="t-lbl">${t('sSolved')}</div></div>
      <div class="tile"><div class="t-val">${allP.length ? Math.round((firstTry / allP.length) * 100) : 0}%</div><div class="t-lbl">${t('sAcc')}</div></div>
      <div class="tile"><div class="t-val ${streak ? 'good' : ''}">${streak}</div><div class="t-lbl">${t('sStreak')}</div></div>
    </div>

    ${sigs.length ? `<div class="card"><h3>${t('progress')}</h3>
      <select class="select" id="sigSelect">${sigs.map((s) => `<option value="${esc(s)}" ${s === statsSig ? 'selected' : ''}>${esc(modeTitle(groups[s][0]))} · ${opsShort(s)} — ${t('gamesBest', { n: groups[s].length, b: fmtScore(bestFor(s)) })}</option>`).join('')}</select>
      <canvas class="chart" id="chart"></canvas>
      <div class="legend"><span id="chartInfo"></span></div>
    </div>` : ''}

    <div class="card"><h3>${t('opSpeed')} <span class="note">${t('last40')}</span></h3><div class="bars">
      ${opRows.map((o) => `<div class="bar-row"><span class="op">${OPS[o.k]}</span>
        <div><div class="bar"><div style="width:${(o.t / maxT) * 100}%"></div></div>
        <div class="muted" style="font-size:11.5px;margin-top:4px">${Math.round(o.acc * 100)}% ${t('tFirst')} · ${o.n}</div></div>
        <span class="v">${sec(o.t)}s</span></div>`).join('')}
    </div></div>

    <div class="card"><h3>${t('heatmap')} <span class="note">${t('heatNote')}</span></h3>
      <div class="seg full" id="heatSeg" style="margin-bottom:12px">
        <button data-h="mul" class="${heatOp === 'mul' ? 'active' : ''}">× ${opName('mul')}</button>
        <button data-h="div" class="${heatOp === 'div' ? 'active' : ''}">÷ ${opName('div')}</button>
        <button data-h="add" class="${heatOp === 'add' ? 'active' : ''}">${t('heatAdd')}</button>
      </div>
      <div class="heat" id="heat"></div>
      <div class="legend"><span>${t('fast')}</span><span class="grad"></span><span>${t('slowW')}</span></div>
    </div>

    <div class="card"><h3>${t('weakest')}</h3>
      ${weak.length ? `<table><tr><th>${t('thProblem')}</th><th class="num">${t('thAvg')}</th><th class="num">${t('thMiss')}</th><th class="num">${t('thTries')}</th></tr>
      ${weak.map((w) => { const p = makeProblem(w.f.o, w.f.x, w.f.y); return `<tr><td class="mono">${ptext(p)} = ${p.ans}</td><td class="num">${sec(w.t)}</td><td class="num ${w.err ? 'danger' : ''}">${Math.round(w.err * 100)}%</td><td class="num">${w.total}</td></tr>`; }).join('')}</table>
      <button class="primary" id="drillBtn" style="width:100%;margin-top:14px">${t('practiceWeak')}</button>` : `<div class="muted">${t('notEnough')}</div>`}
    </div>

    <div class="card"><h3>${t('recent')}</h3><div class="plist" id="histList">
      ${H.slice(-30).reverse().map((h) => `<div class="prow click" data-id="${h.id}">
        <span>${esc(h.label || modeTitle(h))}<span class="muted" style="font-size:12px"> · ${fmtD(h.date)}</span></span>
        <span>${h.misses + h.skips ? `<span class="tag bad">${t('nMiss', { n: h.misses + h.skips })}</span>` : ''}${h.aborted ? `<span class="tag">${t('partial')}</span>` : ''}</span>
        <span style="font-family:var(--mono)"><b>${h.mode === 'zen' ? h.correct : fmtScore(h)}</b></span></div>`).join('')}
    </div></div>`;

  $('#sigSelect') && ($('#sigSelect').onchange = (e) => { statsSig = e.target.value; drawProgress(groups[statsSig]); });
  $$('#heatSeg button').forEach((b) => b.onclick = () => { heatOp = b.dataset.h; $$('#heatSeg button').forEach((x) => x.classList.toggle('active', x === b)); renderHeat(); });
  $('#drillBtn') && ($('#drillBtn').onclick = () => { S.mode = 'drill'; save(); startGame({ mode: 'drill' }); });
  $$('#histList .prow').forEach((r) => r.onclick = () => {
    const h = DB.history.find((x) => x.id === r.dataset.id);
    if (h) { lastOpts = { mode: h.custom ? 'drill' : h.mode }; renderResults(h, null, true); show('results'); }
  });
  if (sigs.length) drawProgress(groups[statsSig]);
  renderHeat();
}
function opsShort(sig) {
  if (sig.startsWith('daily') || sig.startsWith('drill')) return '';
  const s = sig.split(':').pop();
  return OP_KEYS.filter((k) => s.includes(k)).map((k) => OPS[k]).join(' ');
}
function renderHeat() {
  const el = $('#heat'); if (!el) return;
  const add = heatOp === 'add', lo = add ? 0 : 2, n = add ? 10 : 11;
  const grid = {};
  const put = (i, j, f) => {
    const g = grid[`${i},${j}`] || (grid[`${i},${j}`] = { t: [], w: 0 });
    for (const r of f.r) { if (r[1]) g.w++; else g.t.push(r[0]); }
  };
  for (const f of Object.values(DB.facts)) {
    let a, b;
    if (heatOp === 'mul' && f.o === 'mul') { a = f.x; b = f.y; }
    else if (heatOp === 'div' && f.o === 'div') { a = f.y; b = f.x / f.y; }
    else if (add && f.o === 'add') { a = Math.floor(f.x / 10); b = Math.floor(f.y / 10); }
    else continue;
    if (a < lo || b < lo || a >= lo + n || b >= lo + n) continue;
    put(a, b, f);
    if ((heatOp === 'mul' || add) && a !== b) put(b, a, f);
  }
  const vals = Object.values(grid).map((g) => avg(g.t)).filter(Boolean);
  const mn = Math.min(...vals, Infinity), mx = Math.max(...vals, 0);
  const stops = [[110, 231, 168], [245, 192, 99], [255, 107, 107]];
  const color = (v) => {
    if (!v) return 'var(--s2)';
    const r = mx > mn ? (v - mn) / (mx - mn) : 0;
    const i = r < 0.5 ? 0 : 1, f = r < 0.5 ? r * 2 : (r - 0.5) * 2;
    return `rgba(${stops[i].map((s, j) => Math.round(s + (stops[i + 1][j] - s) * f)).join(',')},${0.25 + r * 0.6})`;
  };
  const lab = (i) => (add ? `${i}0` : i);
  el.style.gridTemplateColumns = `repeat(${n + 1}, 1fr)`;
  let html = `<div class="hd">${add ? '+' : OPS[heatOp]}</div>`;
  for (let j = lo; j < lo + n; j++) html += `<div class="hd">${lab(j)}</div>`;
  for (let i = lo; i < lo + n; i++) {
    html += `<div class="hd">${lab(i)}</div>`;
    for (let j = lo; j < lo + n; j++) {
      const g = grid[`${i},${j}`], v = g ? avg(g.t) : 0;
      const title = heatOp === 'div' ? `${i * j} ÷ ${i}` : add ? `${i}x + ${j}x` : `${i} × ${j}`;
      html += `<div class="hc" title="${title}${v ? ` · ${sec(v)}s` : ''}" style="background:${color(v)};${g && g.w ? 'box-shadow:inset 0 0 0 1.5px var(--bad)' : ''}">${v ? sec(v, 1) : ''}</div>`;
    }
  }
  el.innerHTML = html;
  el.style.fontSize = window.innerWidth < 480 ? '8.5px' : '10.5px';
}
function drawProgress(list) {
  const cv = $('#chart'); if (!cv || !list) return;
  const lower = MODES[list[0].mode].lower;
  const pts = list.filter((h) => !h.aborted).map((h) => (lower ? h.score / 1000 : h.score));
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, hgt = cv.clientHeight;
  cv.width = w * dpr; cv.height = hgt * dpr;
  const c = cv.getContext('2d'); c.scale(dpr, dpr); c.clearRect(0, 0, w, hgt);
  const cs = getComputedStyle(document.documentElement);
  const acc = cs.getPropertyValue('--accent').trim(), line = cs.getPropertyValue('--line').trim(), mut = cs.getPropertyValue('--dim').trim();
  const info = $('#chartInfo');
  if (!pts.length) { info.textContent = t('noFinished'); return; }
  const pad = { l: 30, r: 6, t: 10, b: 10 };
  const mn = Math.min(...pts), mx = Math.max(...pts), span = mx - mn || Math.max(1, mx * 0.1);
  const y0 = mn - span * 0.15, y1 = mx + span * 0.15;
  const X = (i) => pad.l + (pts.length === 1 ? (w - pad.l - pad.r) / 2 : (i / (pts.length - 1)) * (w - pad.l - pad.r));
  const Y = (v) => pad.t + (1 - (v - y0) / (y1 - y0)) * (hgt - pad.t - pad.b);
  c.font = '10px ui-monospace, monospace'; c.fillStyle = mut; c.strokeStyle = line; c.lineWidth = 1;
  for (let i = 0; i <= 3; i++) { const v = y0 + ((y1 - y0) * i) / 3, y = Y(v); c.beginPath(); c.moveTo(pad.l, y); c.lineTo(w - pad.r, y); c.stroke(); c.fillText(v.toFixed(0), 2, y + 3); }
  const best = lower ? mn : mx;
  c.setLineDash([3, 4]); c.strokeStyle = mut; c.beginPath(); c.moveTo(pad.l, Y(best)); c.lineTo(w - pad.r, Y(best)); c.stroke(); c.setLineDash([]);
  c.fillStyle = acc; c.globalAlpha = 0.45;
  pts.forEach((v, i) => { c.beginPath(); c.arc(X(i), Y(v), pts.length > 60 ? 1.5 : 2.5, 0, Math.PI * 2); c.fill(); });
  c.globalAlpha = 1; c.strokeStyle = acc; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath();
  pts.forEach((_, i) => { const v = avg(pts.slice(Math.max(0, i - 4), i + 1)); i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v)); });
  c.stroke();
  const delta = pts.length >= 6 ? (lower ? avg(pts.slice(0, 5)) - avg(pts.slice(-5)) : avg(pts.slice(-5)) - avg(pts.slice(0, 5))) : null;
  info.textContent = t('chartInfo', { n: pts.length, b: lower ? best.toFixed(1) + t('sec') : best }) + (delta != null ? t('chartDelta', { d: `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}` }) : '');
}

/* ---------- Settings ---------- */
function renderSettings() {
  const tog = (key) => `<button class="toggle ${S[key] ? 'on' : ''}" data-tog="${key}" role="switch" aria-checked="${!!S[key]}"></button>`;
  const seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-seg="${key}" data-v="${v}" class="${String(S[key]) === String(v) ? 'active' : ''}">${l}</button>`).join('')}</div>`;
  const row = (title, desc, ctrl, cls = '') => `<div class="set-row ${cls}"><div class="s-text"><div class="s-title">${title}</div>${desc ? `<div class="s-desc">${desc}</div>` : ''}</div>${ctrl ? `<div class="s-ctrl">${ctrl}</div>` : ''}</div>`;
  const num = (path, v, min = 0, max = 99999) => `<input class="num-in" type="number" inputmode="numeric" min="${min}" max="${max}" data-num="${path}" value="${v}">`;
  const range = (op) => { const o = S.ops[op]; return `<div class="range-row">${num(`${op}.a.0`, o.a[0])}–${num(`${op}.a.1`, o.a[1])} ${OPS[op]} ${num(`${op}.b.0`, o.b[0])}–${num(`${op}.b.1`, o.b[1])}</div>`; };
  const group = (title, rows) => `<div class="section-title">${title}</div><div class="set-list">${rows}</div>`;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const pm = presetMatch();
  const presets = [...BUILTIN_PRESETS, ...DB.presets];

  $('#settings').innerHTML =
    group('Dil · Language', row(t('langRow'), '', seg('lang', [['auto', t('langAuto')], ['tr', 'Türkçe'], ['en', 'English']]))) +
    group(t('gRanges'),
      row(t('preset'), '', `<select class="select" id="presetSel">${pm ? '' : `<option value="">${t('presetCustom')}</option>`}${presets.map((p) => `<option value="${esc(p.id)}" ${pm && pm.id === p.id ? 'selected' : ''}>${esc(presetName(p))}</option>`).join('')}</select>`) +
      row(`${OPS.add} ${opName('add')}`, t('addD'), range('add'), 'wrap') +
      row(`${OPS.mul} ${opName('mul')}`, t('mulD'), range('mul'), 'wrap') +
      row(t('savePreset'), '', `<button class="secondary" id="savePreset" style="padding:8px 14px">${t('save')}</button>`) +
      DB.presets.map((p) => row(esc(p.name), t('myPreset'), `<button class="ghost danger" data-delpreset="${esc(p.id)}">${t('del')}</button>`)).join('')) +
    group(t('gGame'),
      row(t('inputMode'), t('inputModeD'), seg('inputMode', [['auto', t('auto')], ['enter', 'Enter']])) +
      row(t('clearOnWrong'), t('clearOnWrongD'), tog('clearOnWrong')) +
      row(t('strict'), t('strictD'), tog('strictPrefix')) +
      row(t('allowSkip'), t('allowSkipD'), tog('allowSkip')) +
      row(t('countdown'), t('countdownD'), tog('countdown')) +
      row(t('slowFactor'), t('slowFactorD'), seg('slowFactor', [[1.5, '1.5×'], [1.8, '1.8×'], [2.5, '2.5×']])) +
      row(t('survBonus'), t('survBonusD'), num('survivalBonus', S.survivalBonus, 0, 60)) +
      row(t('survPen'), t('survPenD'), num('survivalPenalty', S.survivalPenalty, 0, 60))) +
    group(t('gLook'),
      row(t('accent'), '', `<div class="swatches">${ACCENTS.map((a) => `<button class="swatch ${S.accent === a.id ? 'active' : ''}" data-accent="${a.id}" style="background:${a.c}" aria-label="${a.id}"></button>`).join('')}</div>`) +
      row(t('size'), '', seg('size', [['s', 'S'], ['m', 'M'], ['l', 'L']])) +
      row(t('keypad'), t('keypadD'), seg('keypad', [['auto', t('auto')], ['on', t('on')], ['off', t('off')]])) +
      row(t('layout'), '', seg('keypadLayout', [['phone', '1 2 3'], ['calc', '7 8 9']])) +
      row(t('showTimer'), '', tog('showTimer')) +
      row(t('showScore'), '', tog('showScore')) +
      row(t('showProgress'), '', tog('showProgress')) +
      row(t('liveRateS'), '', tog('showLiveRate'))) +
    group(t('gFeedback'), row(t('sound'), '', tog('sound')) + row(t('haptics'), '', tog('haptics')) + row(t('wake'), '', tog('wakeLock'))) +
    group(t('gData'),
      row(t('export'), t('exportD', { g: DB.history.length, f: Object.keys(DB.facts).length }), `<button class="secondary" id="exportBtn" style="padding:8px 14px">${t('download')}</button>`) +
      row(t('import'), t('importD'), `<button class="secondary" id="importBtn" style="padding:8px 14px">${t('choose')}</button><input type="file" id="importFile" accept="application/json,.json" hidden>`) +
      row(t('resetHist'), t('resetHistD'), `<button class="ghost danger" id="resetHist">${t('reset')}</button>`) +
      row(t('resetSet'), '', `<button class="ghost danger" id="resetSet">${t('reset')}</button>`)) +
    group(t('gApp'),
      row(t('addHome'), standalone ? t('addHomeStandalone') : isIOS ? t('addHomeIOS') : t('addHomeOther'), deferredInstall ? `<button class="primary" id="installBtn2" style="padding:8px 14px">${t('install')}</button>` : '') +
      row(t('shortcuts'), t('shortcutsD'), '')) +
    `<div class="foot">OrionsMath v${VERSION} · ${t('foot')}</div>`;

  const root = $('#settings');
  const rerender = () => { save(); renderSettings(); };
  $$('[data-tog]', root).forEach((b) => b.onclick = () => { S[b.dataset.tog] = !S[b.dataset.tog]; rerender(); });
  $$('[data-seg]', root).forEach((b) => b.onclick = () => {
    const k = b.dataset.seg;
    S[k] = typeof DEFAULT_SETTINGS[k] === 'number' ? parseFloat(b.dataset.v) : b.dataset.v;
    applyAppearance(); if (k === 'lang') applyLang(); rerender();
  });
  $$('[data-accent]', root).forEach((b) => b.onclick = () => { S.accent = b.dataset.accent; applyAppearance(); rerender(); });
  $$('[data-num]', root).forEach((inp) => inp.onchange = () => {
    const path = inp.dataset.num.split('.');
    const v = parseInt(inp.value, 10);
    if (!Number.isFinite(v)) { renderSettings(); return; }
    const c = clamp(v, +inp.min, +inp.max);
    if (path.length === 1) S[path[0]] = c;
    else { S.ops[path[0]][path[1]][+path[2]] = c; if (Math.max(...S.ops.mul.a) === 0) S.ops.mul.a[1] = 1; }
    rerender();
  });
  $('#presetSel').onchange = (e) => { const p = presets.find((x) => x.id === e.target.value); if (p) { S.ops = structuredClone(p.ops); rerender(); } };
  $('#savePreset').onclick = () => {
    const name = prompt(t('presetName'), `${t('custom')} ${DB.presets.length + 1}`);
    if (!name) return;
    DB.presets.push({ id: 'u' + Date.now().toString(36), name: name.slice(0, 40), ops: structuredClone(S.ops) });
    rerender(); toast(t('saved'));
  };
  $$('[data-delpreset]', root).forEach((b) => b.onclick = () => { DB.presets = DB.presets.filter((p) => p.id !== b.dataset.delpreset); rerender(); });
  $('#exportBtn').onclick = () => {
    const blob = new Blob([JSON.stringify({ app: 'OrionsMath', v: VERSION, settings: S, ...DB })], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `orionsmath-${todayKey()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#importBtn').onclick = () => $('#importFile').click();
  $('#importFile').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.history) || typeof d.facts !== 'object') throw new Error('format');
      if (!confirm(t('importConfirm', { n: d.history.length }))) return;
      localStorage.setItem(KEY, JSON.stringify({ settings: d.settings || S, history: d.history, facts: d.facts, presets: d.presets || [] }));
      load(); applyAppearance(); applyLang(); renderSettings(); toast(t('imported'));
    } catch { toast(t('badFile')); }
  };
  $('#resetHist').onclick = () => { if (!confirm(t('resetHistConfirm'))) return; DB.history = []; DB.facts = {}; save(true); renderSettings(); toast(t('histCleared')); };
  $('#resetSet').onclick = () => { if (!confirm(t('resetSetConfirm'))) return; S = structuredClone(DEFAULT_SETTINGS); save(true); applyAppearance(); applyLang(); renderSettings(); };
  $('#installBtn2') && ($('#installBtn2').onclick = doInstall);
}

/* ---------- Install (PWA) ---------- */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; $('#installBtn').hidden = false; });
window.addEventListener('appinstalled', () => { deferredInstall = null; $('#installBtn').hidden = true; toast(t('installed')); });
async function doInstall() {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice.catch(() => null);
  deferredInstall = null; $('#installBtn').hidden = true;
  if (view === 'settings') renderSettings();
}

/* ---------- Keyboard ---------- */
const KEYMAP = { Backspace: 'Backspace', Delete: 'Clear', Enter: 'Enter', NumpadEnter: 'Enter', Escape: 'Escape', Tab: 'Skip' };
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'select' || tag === 'textarea';
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;

  if (view === 'game') {
    if (G && G.paused) {
      if (key === 'Escape' || key === 'Enter') { e.preventDefault(); togglePause(false); }
      else if (key === 'r') { e.preventDefault(); restartGame(); }
      else if (key === 'q') { e.preventDefault(); quitGame(); }
      return;
    }
    const k = /^[0-9]$/.test(key) ? key : KEYMAP[key];
    if (k) { e.preventDefault(); onKey(k); const b = $(`#keypad [data-k="${k}"]`); if (b) flashKey(b); }
    return;
  }
  if (typing) return;
  if (view === 'home') {
    if (key === 'Enter' || key === ' ') { e.preventDefault(); startGame(); }
    else if (/^[1-8]$/.test(key)) { S.mode = MODE_KEYS[+key - 1]; save(); renderHome(); }
  } else if (view === 'results') {
    if (key === 'Enter' || key === 'r') { e.preventDefault(); replay(); }
    else if (key === 'Escape') show('home');
    else if (key === 'd' && lastSession) drillSession(lastSession);
  } else if (key === 'Escape') show('home');
});

/* ---------- Init ---------- */
function init() {
  load();
  applyAppearance();
  applyLang();
  $$('[data-nav]').forEach((b) => b.onclick = () => show(b.dataset.nav));
  $('#installBtn').onclick = doInstall;
  $('#pauseBtn').onclick = () => togglePause(true);
  $('#skipBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); onSkip(); });
  $('#resumeBtn').onclick = () => togglePause(false);
  $('#restartBtn').onclick = restartGame;
  $('#finishBtn').onclick = () => endGame(true);
  $('#quitBtn').onclick = quitGame;
  document.addEventListener('visibilitychange', () => {
    if (!G || !G.started || G.ended) return;
    if (document.hidden) togglePause(true); else lockScreen(true);
  });
  window.addEventListener('resize', () => { if (view === 'stats') renderHeat(); });
  show('home');
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
}
init();
