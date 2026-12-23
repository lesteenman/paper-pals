// Keeps the installed app up to date (see sw.js). A new version is used at the next start, or as soon as
// nobody is playing: on the home screen, after a quiet while or when the app goes to the background.
const QUIET = 20; // seconds without a touch on the home screen

export const update = {
  on: false, date: 0, next: null, checking: false, asked: false,
  /** calm: is this a moment when nobody would notice a reload? idle: seconds since the last touch. */
  start(calm, idle, src = 'sw.js') {
    const sw = navigator.serviceWorker; if (!sw) return;
    const send = (m) => sw.ready.then((r) => r.active?.postMessage(m)).catch(() => {});
    const change = () => {
      if (!this.next || !calm()) return;
      if (!(this.asked || document.hidden || idle() > QUIET)) return;
      try { if (sessionStorage.getItem('updated') === this.next) return; sessionStorage.setItem('updated', this.next); } catch { return; } // once for each version, whatever happens
      location.reload();
    };
    this.check = () => { this.checking = true; send('check'); };
    this.now = () => { this.asked = true; if (this.next) change(); else this.check(); };
    sw.addEventListener('message', ({ data }) => {
      if (data.kind === 'checking') this.checking = true;
      else if (data.kind === 'state') { Object.assign(this, { on: true, date: data.date, next: data.next, checking: data.checking }); if (this.asked && !data.next && !data.checking) this.asked = false; change(); }
    });
    sw.register(src, { updateViaCache: 'none' }).then(() => { send('state'); this.check(); }).catch(() => {});
    setInterval(change, 2000); setInterval(this.check, 30 * 60e3);
    let away = 0;
    document.addEventListener('visibilitychange', () => { if (document.hidden) { away = Date.now(); change(); } else if (Date.now() - away > 60e3) this.check(); });
  },
  check() {}, now() {},
  /** When this version was put online, such as 23-12 17:04. */
  get label() { if (!this.date) return ''; const d = new Date(this.date), p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())}-${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`; },
};
