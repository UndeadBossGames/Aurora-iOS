// Aurora for iPhone: finds out which iPhone and iOS this is and fits the app to it.
// It sets classes on <body> (dev-island, dev-notch, dev-home, dev-small, dev-big, ios-17, perf-low...),
// says what the phone can do (Device.can) and gives the Store a one-line description of the phone.
const Device = (() => {
  const Cap = window.Capacitor || {};
  const plug = Cap.registerPlugin ? Cap.registerPlugin('AuroraAudio') : null;
  const NAMES = {
    'iPhone8,4': 'iPhone SE', 'iPhone9,1': 'iPhone 7', 'iPhone9,3': 'iPhone 7', 'iPhone9,2': 'iPhone 7 Plus', 'iPhone9,4': 'iPhone 7 Plus',
    'iPhone10,1': 'iPhone 8', 'iPhone10,4': 'iPhone 8', 'iPhone10,2': 'iPhone 8 Plus', 'iPhone10,5': 'iPhone 8 Plus', 'iPhone10,3': 'iPhone X', 'iPhone10,6': 'iPhone X',
    'iPhone11,2': 'iPhone XS', 'iPhone11,4': 'iPhone XS Max', 'iPhone11,6': 'iPhone XS Max', 'iPhone11,8': 'iPhone XR', 'iPhone12,1': 'iPhone 11', 'iPhone12,3': 'iPhone 11 Pro',
    'iPhone12,5': 'iPhone 11 Pro Max', 'iPhone12,8': 'iPhone SE (2nd gen)', 'iPhone13,1': 'iPhone 12 mini', 'iPhone13,2': 'iPhone 12', 'iPhone13,3': 'iPhone 12 Pro', 'iPhone13,4': 'iPhone 12 Pro Max',
    'iPhone14,4': 'iPhone 13 mini', 'iPhone14,5': 'iPhone 13', 'iPhone14,2': 'iPhone 13 Pro', 'iPhone14,3': 'iPhone 13 Pro Max', 'iPhone14,6': 'iPhone SE (3rd gen)',
    'iPhone14,7': 'iPhone 14', 'iPhone14,8': 'iPhone 14 Plus', 'iPhone15,2': 'iPhone 14 Pro', 'iPhone15,3': 'iPhone 14 Pro Max', 'iPhone15,4': 'iPhone 15', 'iPhone15,5': 'iPhone 15 Plus',
    'iPhone16,1': 'iPhone 15 Pro', 'iPhone16,2': 'iPhone 15 Pro Max', 'iPhone17,3': 'iPhone 16', 'iPhone17,4': 'iPhone 16 Plus', 'iPhone17,1': 'iPhone 16 Pro', 'iPhone17,2': 'iPhone 16 Pro Max', 'iPhone17,5': 'iPhone 16e',
  };
  const info = { ios: 0, iosFull: '', model: '', name: 'iPhone', idiom: 'iphone', width: 0, height: 0, top: 0, island: false, notch: false, small: false, big: false, tier: 'high', lowPower: false, memGB: 0, simulator: false, native: false };

  function fromUA() {
    const ua = navigator.userAgent || '';
    const m = ua.match(/OS (\d+)[_.](\d+)(?:[_.](\d+))?/);
    if (m) { info.ios = +m[1] + (+m[2] / 100); info.iosFull = `${m[1]}.${m[2]}${m[3] && m[3] !== '0' ? '.' + m[3] : ''}`; }
    info.idiom = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ipad' : 'iphone';
    info.name = info.idiom === 'ipad' ? 'iPad' : 'iPhone';
  }
  function measure() {
    info.width = Math.min(screen.width || 0, screen.height || 0) || window.innerWidth;
    info.height = Math.max(screen.width || 0, screen.height || 0) || window.innerHeight;
    let top = info.top;
    try {
      const p = document.createElement('div');
      p.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top)';
      document.body.appendChild(p);
      top = parseFloat(getComputedStyle(p).paddingTop) || 0; p.remove();
    } catch {}
    if (top) info.top = top;
    info.island = info.top >= 54 && info.idiom === 'iphone';
    info.notch = !info.island && info.top >= 40 && info.idiom === 'iphone';
    info.small = info.width <= 375;
    info.big = info.width >= 428;
  }
  function rate() {
    const n = (info.model.match(/iPhone(\d+),/) || [])[1];
    const gen = n ? +n : 0;
    // iPhone 8 / X and older, 2 GB phones, or old iOS: keep it light
    if ((gen && gen <= 10) || (info.memGB && info.memGB <= 2) || (info.ios && info.ios < 15)) info.tier = 'low';
    else if ((gen && gen <= 12) || (info.memGB && info.memGB <= 4)) info.tier = 'mid';
    else info.tier = 'high';
    if (info.name === 'iPhone' && NAMES[info.model]) info.name = NAMES[info.model];
  }
  const can = () => {
    const sup = (a, b) => { try { return !!(window.CSS && CSS.supports(a, b)); } catch { return false; } };
    return {
      altIcons: info.ios >= 10.03 || !info.ios,
      glass: sup('-webkit-backdrop-filter', 'blur(2px)') || sup('backdrop-filter', 'blur(2px)'),
      zoom: sup('zoom', '1.1'),
      vinyl: true,
      motion: info.tier !== 'low',
      haptics: true,
    };
  };
  function apply() {
    const b = document.body; if (!b) return;
    measure(); rate();
    [...b.classList].filter((c) => /^(ios-\d+|dev-|perf-)/.test(c)).forEach((c) => b.classList.remove(c));
    b.classList.add('dev-ios', 'dev-' + info.idiom, 'ios-' + Math.floor(info.ios || 0), 'perf-' + info.tier);
    b.classList.add(info.island ? 'dev-island' : info.notch ? 'dev-notch' : 'dev-home');
    if (info.small) b.classList.add('dev-small');
    if (info.big) b.classList.add('dev-big');
    if (info.lowPower) b.classList.add('dev-lowpower');
    b.style.setProperty('--dev-top', info.top + 'px');
    try { window.dispatchEvent(new CustomEvent('aurora-device', { detail: info })); } catch {}
  }
  const describe = () => {
    const bits = [info.name, info.iosFull ? 'iOS ' + info.iosFull : ''];
    bits.push(info.island ? 'Dynamic Island' : info.notch ? 'notch' : 'Home button');
    return bits.filter(Boolean).join(' • ');
  };
  async function install() {
    fromUA(); apply();
    window.addEventListener('resize', apply);
    window.addEventListener('orientationchange', () => setTimeout(apply, 300));
    if (plug && plug.deviceInfo) {
      try {
        const d = await plug.deviceInfo();
        info.native = true; info.model = d.model || ''; info.simulator = !!d.simulator; info.memGB = d.memoryGB || 0; info.lowPower = !!d.lowPower;
        if (d.idiom) info.idiom = d.idiom;
        if (d.system) { const p = String(d.system).split('.'); info.ios = +p[0] + (+(p[1] || 0) / 100); info.iosFull = d.system; }
        if (d.safeTop) info.top = d.safeTop;
        info.name = info.idiom === 'ipad' ? 'iPad' : (NAMES[info.model] || 'iPhone');
        apply();
      } catch (e) { console.warn('deviceInfo', e); }
    }
  }
  return { install, info, can, describe, apply };
})();
