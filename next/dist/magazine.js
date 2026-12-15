/*! Etara Shop magazine viewer. Page flip: StPageFlip (MIT). Loads data/current.json. */
(function () {
  'use strict';
  if (window.__etmMag) return; window.__etmMag = 1;
  function goto(u) { location.href = u; }
  var SCRIPT = document.currentScript && document.currentScript.src || '';
  var BASE = SCRIPT ? SCRIPT.replace(/dist\/magazine(\.min)?\.js.*$/, '') : '';
  var STORE_URL = 'https://etarashop.com/';
  var CAMPAIGN = 'magazine_2027';   // utm_campaign of every link that leaves the magazine and of every shared link
  var FLIP_JS = BASE + 'dist/vendor/page-flip.browser.js';   // self-hosted page-flip 2.0.7 (MIT, licence beside it)
  // colours are CSS variables (:root-like block below); C.pink = the sale / accent colour (pink), C.accent = fills / icons
  var C = { green: 'var(--et-primary)', green2: 'var(--et-primary-tint)', pink: 'var(--et-sale)', accent: 'var(--et-accent)', pink2: 'var(--et-accent-tint)', ink: 'var(--et-ink)', mute: 'var(--et-muted)', line: 'var(--et-line)', bg: 'var(--et-stage)' };
  var dl;   // set below: the store's GTM dataLayer when embedded, an own list when standalone (gtag is called directly there)
  var ED = null;
  var MODEG = null;   // r7: how the reader is viewing the pages: flip (desktop book), turn (phone page turning) or scroll (phone column)
  // ON_STORE: embedded on etarashop.com (GTM reads dataLayer). Otherwise standalone (QR / WhatsApp / app links):
  // events go straight to GA4 through gtag (index.html loads it), and every product link carries UTMs.
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ON_STORE = /(^|\.)etarashop\.com$/.test(location.hostname);
  dl = ON_STORE ? (window.dataLayer = window.dataLayer || []) : (window.etmDataLayer = window.etmDataLayer || []);
  var QS = new URLSearchParams(location.search);
  var ENTRY = { source: QS.get('utm_source') || (document.referrer ? 'referral' : 'direct'), medium: QS.get('utm_medium') || (QS.get('utm_source') ? '' : 'none'), campaign: QS.get('utm_campaign') || CAMPAIGN };
  // r9: the store opens in a NEW TAB and the magazine stays open behind it. gtag sends events in batches (about every 5 s); a same-tab jump
  // lost the last batch (measured on the live preview: the product preview, select_promotion and magazine_product_click never reached GA4).
  // With the magazine still open, the batch goes out normally. The GA4 linker still adds _gl on the click.
  function newTab(a) { if (ON_STORE || !a) return; a.target = '_blank'; a.rel = 'noopener'; var l = a.getAttribute('aria-label'); a.setAttribute('aria-label', (l || a.textContent.trim()) + ' (بيفتح في صفحة جديدة)'); }
  function send(ev, o, beacon) {
    if (o.ecommerce) dl.push({ ecommerce: null });   // GTM (store): clear the previous ecommerce object, the GA4 tag reads ecommerce.items
    dl.push(o);
    if (!ON_STORE && typeof window.gtag === 'function') { var g = {}; for (var k in o) if (k !== 'event' && k !== 'ecommerce') g[k] = o[k]; if (beacon) g.transport_type = 'beacon'; window.gtag('event', ev, g); }   // gtag (standalone) takes items / currency / value at the top level
  }
  // R4: product identity on the click / preview events: item_id = the Shopify variant id (the chosen kind's own id), price = the price shown now, items[] in GA4 shape
  function ident(h) {
    if (!h) return {};
    var pr = (h.__pr || { now: h.price }).now, it = { item_id: h.pid, item_name: h.title, price: pr, item_category: h.cat || '' };
    if (!it.item_id) it.item_id = h.id;
    var o = { item_id: it.item_id, item_name: h.title, price: pr, item_category: it.item_category, currency: 'EGP', value: pr, items: [it] };
    if (ON_STORE) o.ecommerce = { currency: 'EGP', value: pr, items: [it] };
    return o;
  }
  function track(ev, p, beacon) {   // beacon: the page is about to navigate away (standalone: GA4 sends it with sendBeacon so the hit survives)
    try {
      var o = { event: ev, magazine: 'etara-magazine', magazine_brand: 'etara', magazine_edition: ED && ED.id, magazine_host: ON_STORE ? 'store' : 'standalone', magazine_entry_source: ENTRY.source, magazine_entry_medium: ENTRY.medium }; if (MODEG) o.magazine_mode = MODEG;
      var hh = p && p._h; for (var k in p) if (k !== '_h') o[k] = p[k];
      if (hh) { var id = ident(hh); for (var q in id) if (o[q] == null) o[q] = id[q]; }
      send(ev, o, beacon);
      if (ev === 'select_promotion') { var c = {}; for (var j in o) c[j] = o[j]; c.event = 'magazine_product_click'; send('magazine_product_click', c, beacon); }
    } catch (x) {}
  }
  function shareUrl(u, content) { try { var x = new URL(u, location.href); ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (k) { x.searchParams.delete(k); }); x.searchParams.set('utm_source', 'whatsapp'); x.searchParams.set('utm_medium', 'list_share'); x.searchParams.set('utm_campaign', CAMPAIGN); if (content) x.searchParams.set('utm_content', content); return x.toString(); } catch (e) { return u; } }
  function utm(u, content) {   // standalone only: keep the original channel (qr, app, whatsapp...) on the store visit
    if (ON_STORE || !/^https:\/\/(www\.)?etarashop\.com\//.test(u || '')) return u;
    if (ENTRY.source === 'etarashop') try { var y = new URL(u); ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (k) { y.searchParams.delete(k); }); y.searchParams.set('mag', content || 'store'); return y.toString(); } catch (e) { return u; }   // came from the store: UTMs here would overwrite the visitor's real source (ad, search)
    try { var x = new URL(u); x.searchParams.set('utm_source', ENTRY.source === 'direct' ? 'magazine' : ENTRY.source); x.searchParams.set('utm_medium', ENTRY.medium && ENTRY.medium !== 'none' ? ENTRY.medium : 'magazine');
      x.searchParams.set('utm_campaign', CAMPAIGN); if (content) x.searchParams.set('utm_content', content); return x.toString(); } catch (e) { return u; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function egp(v) { if (v == null || isNaN(v)) return ''; var r = Math.round(v * 100) / 100; return r.toLocaleString('en-US', r % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {}); }   // r2: 205.2 -> 205.20, as printed
  function sized(src, w) { return PAGE_RE.test(src) ? String(src).replace(PAGE_RE, '$1' + (w <= 240 ? '-240' : w <= 900 ? '-900' : w <= 1200 ? '-1200' : '') + '.webp') : src; }   // page images come in four widths; product pictures are used as they are
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function svg(d, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 18) + '" height="' + (s || 18) + '" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  /* Icons: Lucide (ISC License, https://lucide.dev; parts derived from Feather, MIT, Cole Bemis) */
  function lu(inner, sz, sw) { return '<svg viewBox="0 0 24 24" width="' + (sz || 18) + '" height="' + (sz || 18) + '" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.9) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>'; }
  var LU = {
    cartplus: '<path d="M16 5h6"/><path d="M19 2v6"/><path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"/><path d="M4.564 5H12"/><path d="M6.25 14h12.712a2 2 0 0 0 1.991-1.57l.172-1.041"/><circle cx="18" cy="20" r="2"/><circle cx="8" cy="20" r="2"/>',
    ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.34-4.34"/>',
    heart: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>'
  };
  var I = {
    r: svg('M9 6l6 6-6 6', 22), l: svg('M15 6l-6 6 6 6', 22), bag: svg('M6 7h12l-1 13H7L6 7zm3 0a3 3 0 016 0', 16), cart: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3.06 15.19l.37-2.07c.43-2.45.65-3.67 1.5-4.4C5.78 8 7.01 8 9.47 8h5.06c2.46 0 3.68 0 4.54.72.85.73 1.07 1.95 1.5 4.4l.37 2.07c.6 3.39.9 5.08-.02 6.2-.92 1.11-2.62 1.11-6.02 1.11H9.1c-3.4 0-5.1 0-6.02-1.11-.92-1.12-.62-2.81-.02-6.2z" stroke="currentColor" stroke-width="1.9"/><path d="M7.5 8l.17-2.01A4.35 4.35 0 0112 2a4.35 4.35 0 014.33 3.99L16.5 8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    list: svg('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'), share: svg('M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7M16 6l-4-4-4 4M12 2v14'), full: svg('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'),
    x: svg('M6 6l12 12M18 6L6 18'), check: svg('M5 12l5 5L20 7', 16), search: svg('M11 18a7 7 0 100-14 7 7 0 000 14zm9 3l-4.3-4.3', 16),
    storebag: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3.06 15.19l.37-2.07c.43-2.45.65-3.67 1.5-4.4C5.78 8 7.01 8 9.47 8h5.06c2.46 0 3.68 0 4.54.72.85.73 1.07 1.95 1.5 4.4l.37 2.07c.6 3.39.9 5.08-.02 6.2-.92 1.11-2.62 1.11-6.02 1.11H9.1c-3.4 0-5.1 0-6.02-1.11-.92-1.12-.62-2.81-.02-6.2z" stroke="currentColor" stroke-width="1.9"/><path d="M7.5 8l.17-2.01A4.35 4.35 0 0112 2a4.35 4.35 0 014.33 3.99L16.5 8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    trolley: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 4h2.6l2.3 10.2h10.1l2.1-7.4H6.3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.2" cy="18.6" r="1.7" fill="currentColor"/><circle cx="16.4" cy="18.6" r="1.7" fill="currentColor"/></svg>',
    shop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8zm3 0V7a3 3 0 016 0v1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'
  };

  I.cart = lu(LU.cartplus, 18); I.bag = lu(LU.ext, 17); I.list = lu(LU.grid, 18); I.share = lu(LU.share, 18); I.x = lu(LU.x, 20, 2); I.check = lu(LU.check, 18, 2.4); I.search = lu(LU.search, 17); I.heart = lu(LU.heart, 18);
  var SRCW = [900, 1200, 1996];   // page image widths offered to the browser (files p<n>-900 / -1200 / p<n>)
  var PAGE_RE = /(assets\/pages\/p\d+)\.webp/;
  var CSS = [
    '.etm{direction:rtl;color:' + C.ink + ';max-width:1440px;margin:0 auto;-webkit-font-smoothing:antialiased;overflow-x:clip}',
    '.etm *{box-sizing:border-box}.etm button,.etm-sheet button,.etm-drw button,.etm-lb button,.etm-tipbox button,.etm-toast button,.etm-fnav,.etm-sheet,.etm-drw,.etm-lb,.etm-tipbox,.etm-toast{font-family:inherit;line-height:1.25}.etm-sheet,.etm-drw,.etm-lb,.etm-tipbox,.etm-toast,.etm-fnav{font-family:Tajawal,Tahoma,Arial,sans-serif}',
    '.etm-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 12px}',
    '.etm-ttl{display:flex;flex-direction:column;gap:3px;min-width:0}.etm-ttl small{color:' + C.pink + ';font-weight:700;font-size:12px}.etm-ttl b{font-size:20px;line-height:1.3}',
    '.etm-chip{display:inline-flex;align-items:center;gap:6px;background:' + C.green2 + ';color:' + C.green + ';border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700;width:max-content;max-width:100%}',
    '.etm-chip i{width:7px;height:7px;border-radius:50%;background:var(--et-bright);display:inline-block;flex:none}.etm-chip.urgent{background:' + C.pink2 + ';color:' + C.pink + '}.etm-chip.urgent i{background:' + C.pink + '}',
    '.etm-acts{display:flex;gap:8px}.etm-ic{display:inline-flex;align-items:center;gap:6px;height:44px;min-width:44px;padding:0 14px;border-radius:999px;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';font-size:13.5px;cursor:pointer;transition:border-color .15s,color .15s}',
    '.etm-ic:hover,.etm-ic:focus-visible{border-color:' + C.green + ';color:' + C.green + ';outline:none}.etm-ic:focus-visible,.etm-add:focus-visible,.etm-x:focus-visible{box-shadow:0 0 0 3px rgba(47,107,18,.35)}.etm-ic.pri{background:' + C.green + ';border-color:' + C.green + ';color:#fff}.etm-ic.pri:hover{color:#fff;filter:brightness(1.05)}',
    '.etm-page{position:relative;background:#fff;user-select:none;-webkit-user-select:none;overflow:hidden}.etm-page>img{display:block;width:100%!important;height:auto;margin:0!important;max-width:none!important;cursor:zoom-in;background:#EEF1EA}',
    '.etm-hs{min-height:0!important;max-height:none!important;min-width:0!important;position:absolute;display:block;border-radius:12px;cursor:pointer;-webkit-tap-highlight-color:transparent;outline:none}',
    '.etm-hs:before{content:"";position:absolute;inset:0;border-radius:12px;border:2px solid transparent;transition:border-color .2s,background .2s}',
    '.etm-hs:hover:before,.etm-hs:focus-visible:before,.etm-hs.hl:before{border-color:' + C.green + ';background:rgba(47,107,18,.08)}',
    '.etm-dot{position:absolute;left:6px;top:6px;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.96);color:' + C.green + ';display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px ' + C.green + ',0 0 0 4px rgba(255,255,255,.85),0 3px 10px rgba(0,0,0,.3);pointer-events:none;transition:transform .3s cubic-bezier(.34,1.56,.64,1),background .15s,color .15s}',
    '.etm-dot svg{width:20px;height:20px}.etm-seen .etm-dot{animation:etmpop .34s cubic-bezier(.34,1.56,.64,1) both}.etm-seen .etm-hs:nth-child(3n+2) .etm-dot{animation-delay:.06s}.etm-seen .etm-hs:nth-child(3n) .etm-dot{animation-delay:.12s}@keyframes etmpop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}',
    '',
    '.etm-hs:hover .etm-dot,.etm-hs.hl .etm-dot{transform:scale(1.12);background:' + C.green + ';color:#fff;box-shadow:0 0 0 2px #fff,0 3px 12px rgba(47,107,18,.45)}.etm-hs.etm-k-goto .etm-dot{left:50%;top:50%;margin:-17px 0 0 -17px;background:' + C.green + ';color:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.9),0 3px 10px rgba(0,0,0,.3)}',
    '@media (max-width:420px){.etm-dot{width:30px;height:30px;left:4px;top:4px}.etm-dot svg{width:18px;height:18px}}@keyframes etmring{0%{transform:scale(.7);opacity:1}100%{transform:scale(1.55);opacity:0}}',
    '.etm-tipbox{position:fixed;z-index:99998;width:280px;background:#fff;border-radius:16px;box-shadow:0 12px 32px rgba(0,0,0,.22);padding:12px;display:flex;flex-direction:column;gap:10px;opacity:0;pointer-events:none;transition:opacity .15s;direction:rtl}.etm-tipbox.on{opacity:1;pointer-events:auto}',
    '.etm-tipbox .tp{display:flex;gap:10px;align-items:center}.etm-tipbox .tb{display:flex;gap:8px}.etm-tipbox .etm-add{flex:1;height:40px}.etm-tipbox .etm-sec{height:40px;padding:0 12px;font-size:13px;border-radius:10px}',
    '.etm-tipbox img{width:56px!important;height:56px;object-fit:contain;border-radius:8px;background:#fafafa;flex:none}.etm-tipbox>span{display:flex;flex-direction:column;gap:3px;font-size:12.5px;line-height:1.45;min-width:0}.etm-tipbox em{font-style:normal;color:var(--et-primary);font-weight:700;font-size:12px}',
    '.etm-tip-unused{position:absolute;z-index:5;bottom:calc(50% + 22px);right:50%;transform:translateX(50%) translateY(6px);width:240px;background:#fff;border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.2);padding:10px;display:flex;gap:10px;align-items:center;opacity:0;pointer-events:none;transition:opacity .18s,transform .18s}',
    '.etm-hs:hover .etm-tip,.etm-hs:focus-visible .etm-tip{opacity:1;transform:translateX(50%) translateY(0)}',
    '.etm-tip img{width:56px!important;height:56px;object-fit:contain;border-radius:8px;background:#fafafa;flex:none}.etm-tip>span{display:flex;flex-direction:column;gap:3px;font-size:12.5px;line-height:1.45;min-width:0}',
    '.etm-now{color:var(--et-price);font-weight:800;font-size:15px;white-space:nowrap}.etm-was{color:' + C.mute + ';text-decoration:line-through;font-size:12px;white-space:nowrap}',
    '.etm-off{display:inline-block;background:' + C.pink2 + ';color:var(--et-sale);font-weight:700;font-size:12px;border-radius:6px;padding:1px 6px;white-space:nowrap}.etm-oos{color:#a8322d;font-size:12px;font-weight:700}',
    '.etm-br{display:inline-flex;align-items:center;gap:5px;background:' + C.green2 + ';color:' + C.green + ';font-weight:700;font-size:11.5px;border-radius:8px;padding:2px 8px;width:max-content}.etm-add.br{background:#fff;color:' + C.green + ';border:1px solid ' + C.green + '}.etm-hs.etm-k-br .etm-dot{background:' + C.green + '}',
    '.etm-pr{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 6px}',
    '@media (prefers-reduced-motion:reduce){.etm-seen .etm-dot{animation:none}.etm *,.etm-sheet *,.etm-lb *,.etm-drw *{transition:none!important;animation:none!important}}',
    '.etm-desk{display:none}.etm-dwrap{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;align-items:start}.etm-dwrap>*{min-width:0;max-width:100%}.etm-side{min-width:0;overflow:hidden}',
    '.etm-stage{position:relative;display:flex;justify-content:center;align-items:center;padding:14px 66px;background:radial-gradient(ellipse at center,#fff 0,' + C.bg + ' 72%);border-radius:22px;min-height:300px}',
    '.etm-book{transition:transform .45s ease}.etm-arrow{position:absolute;top:50%;transform:translateY(-50%);width:50px;height:50px;border-radius:50%;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.09);z-index:3;transition:opacity .2s,color .15s}',
    '.etm-arrow:hover{color:' + C.green + ';border-color:' + C.green + '}.etm-arrow[disabled]{opacity:.25;cursor:default}.etm-arrow.next{left:8px}.etm-arrow.prev{right:8px}',
    '.etm-pno{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);background:rgba(28,36,22,.85);color:#fff;font-size:12px;border-radius:999px;padding:3px 12px;z-index:3}',
    '.etm-thumbs{display:flex;gap:8px;justify-content:center;margin:12px 0 0;flex-wrap:wrap}.etm-th{width:50px;border-radius:6px;overflow:hidden;border:2px solid transparent;cursor:pointer;opacity:.55;transition:opacity .15s,border-color .15s;background:#fff;padding:0}',
    '.etm-th img{display:block;width:100%!important;height:auto}.etm-th.on,.etm-th:hover{opacity:1;border-color:' + C.green + '}',
    '.etm-side{background:#fff;border:1px solid ' + C.line + ';border-radius:20px;padding:14px}.etm-side h3{margin:0 0 4px;font-size:16px;color:' + C.green + '}.etm-side>p{margin:0 0 10px;color:' + C.mute + ';font-size:12px}',
    '.etm-side .etm-items{display:flex;flex-direction:column;gap:10px}',
    '@media (min-width:1280px){.etm-dwrap{grid-template-columns:minmax(0,1fr) 330px}.etm-side{position:sticky;top:calc(var(--etm-top,90px) + 10px);max-height:calc(100vh - var(--etm-top,90px) - 30px);overflow:auto}}',
    '@media (min-width:900px) and (max-width:1279px){.etm-side .etm-items{flex-direction:row;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:6px}.etm-side .etm-it{flex:0 0 300px;scroll-snap-align:start}}',
    '.etm-it{display:flex;gap:10px;align-items:center;border:1px solid ' + C.line + ';border-radius:14px;padding:9px;background:#fff;transition:border-color .15s,box-shadow .15s}',
    '.etm-it:hover,.etm-it.hl{border-color:' + C.green + ';box-shadow:0 6px 18px rgba(47,107,18,.12)}.etm-it>a.im{flex:none;display:block}.etm-it img{width:64px!important;height:64px;object-fit:contain;border-radius:10px;background:#fafafa;display:block}',
    '.etm-it .tx{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}.etm-it .nm{font-size:12.5px;font-weight:700;line-height:1.45;color:' + C.ink + '!important;text-decoration:none!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.etm-add{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:44px;min-width:44px;padding:0 12px;border-radius:10px;border:0;background:' + C.green + ';color:#fff;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap;transition:filter .15s,background .2s,transform .1s}.etm-add:active{transform:scale(.97)}.etm-add svg{flex:none}',
    '.etm-tipbox:not(.on){visibility:hidden}@media (max-width:420px){.etm-flt{flex-wrap:nowrap!important;overflow-x:auto;scrollbar-width:none}.etm-flt::-webkit-scrollbar{display:none}.etm-flt button{flex:none}}',
    '.etm-noimg{position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:#F4F6EE;color:#1C2416;text-align:center;font-size:15px}.etm-noimg b{font-size:18px}.etm-noimg button{min-height:44px;padding:0 22px;border-radius:999px;border:0;background:' + C.green + ';color:#fff;font:inherit;font-weight:700;cursor:pointer}.etm-ic{white-space:nowrap}.etm-ic svg{flex:none}.etm-pg .etm-it .etm-pr{flex-wrap:wrap}',
    'a.etm-add{text-decoration:none;cursor:pointer}.etm-add:hover{filter:brightness(1.06)}.etm-add.ok{background:' + C.green + '}.etm-add.view{background:' + C.green + ';color:#fff;border:0}.etm-add.ok svg path{stroke-dasharray:24;stroke-dashoffset:24;animation:etmdraw .3s .05s cubic-bezier(.2,0,0,1) forwards}@keyframes etmdraw{to{stroke-dashoffset:0}}.etm-add[disabled]{opacity:.5;cursor:default}',
    '.etm-list{display:block}.etm-chips{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 10px;scrollbar-width:none}.etm-chips::-webkit-scrollbar{display:none}',
    '.etm-chip2{flex:none;width:44px;border-radius:6px;overflow:hidden;border:2px solid transparent;padding:0;background:#fff;opacity:.6;position:relative}.etm-chip2 img{display:block;width:100%!important;height:auto}.etm-chip2.on{border-color:' + C.green + ';opacity:1}',
    '.etm-chip2 span{position:absolute;bottom:2px;left:50%;transform:translateX(-50%);background:rgba(28,36,22,.8);color:#fff;font-size:10px;border-radius:6px;padding:0 5px;line-height:15px}',
    '.etm-pg{background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.06);margin:0 0 18px;scroll-margin-top:calc(var(--etm-top,0px) + 10px)}',
    '.etm-pg .etm-shop{padding:12px 12px 14px;border-top:1px solid ' + C.line + '}.etm-pg .etm-shop h3{margin:0 0 8px;font-size:14.5px;color:' + C.green + '}',
    '.etm-pg .etm-items{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:4px;scrollbar-width:none}.etm-pg .etm-items::-webkit-scrollbar{display:none}.etm-pg .etm-it{flex:0 0 86%;scroll-snap-align:start}',
    '.etm-fnav{position:fixed;left:50%;bottom:calc(16px + var(--etm-bb,0px) + env(safe-area-inset-bottom));transform:translateX(-50%) translateY(20px);z-index:9998;display:flex;align-items:center;gap:2px;background:rgba(28,36,22,.9);color:#fff;border-radius:999px;padding:3px;box-shadow:0 6px 20px rgba(0,0,0,.25);opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;direction:rtl}',
    'body.etm-toasting .etm-fnav{opacity:0!important;pointer-events:none!important}.etm-fnav.show{opacity:1;pointer-events:auto;transform:translateX(-50%)}.etm-fnav button{width:44px;height:44px;border-radius:50%;border:0;background:transparent;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}.etm-fnav span{font-size:12.5px;padding:0 4px;white-space:nowrap}',
    '@media (min-width:900px){.etm-desk{display:block}.etm-list,.etm-fnav{display:none!important}}',
    '@media (max-width:899px){.etm-ttl b{font-size:17px}.etm-bar{margin-bottom:8px}.etm-ic span{display:none}.etm-ic{width:44px;padding:0;justify-content:center}.etm-ic.pri span{display:inline}.etm-ic.pri{width:auto;padding:0 12px}.etm-ic.full{display:none}}',
    '.etm-sheet,.etm-drw,.etm-lb{position:fixed;inset:0;z-index:99999;display:none;direction:rtl}.etm-sheet.open,.etm-drw.open,.etm-lb.open{display:block}',
    '.etm-bg{position:absolute;inset:0;background:rgba(20,20,20,.5);animation:etmfade .2s}',
    '.etm-sheet .box{position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:22px 22px 0 0;padding:10px 18px calc(18px + env(safe-area-inset-bottom));animation:etmup .38s cubic-bezier(.05,.7,.1,1);box-shadow:0 -8px 30px rgba(0,0,0,.2);max-width:560px;margin:0 auto;max-height:85vh;overflow:auto}',
    '.etm-grab{width:44px;height:5px;border-radius:3px;background:#ddd;margin:0 auto 12px}.etm-sheet .etm-row{display:flex;gap:14px;align-items:center}',
    '.etm-sheet .etm-row img{width:100px!important;height:100px;object-fit:contain;border-radius:14px;background:#fafafa;flex:none}.etm-sheet h4{margin:0 0 8px;font-size:15px;line-height:1.5;font-weight:700}',
    '@media (max-width:899px){.etm-sheet .acts{position:sticky;bottom:calc(-18px - env(safe-area-inset-bottom));z-index:3;background:#fff;margin:16px -18px 0;padding:10px 18px calc(10px + env(safe-area-inset-bottom));box-shadow:0 -8px 14px -8px rgba(28,36,22,.16)}}',
    '@media (max-width:899px){.etm .etm-page[data-page="1"] .etm-hs.etm-k-goto:after{top:-14px;bottom:-14px}}',
    '.etm-pulse .etm-stamp.pls:before{animation:none!important}.etm-stamp i.pl{position:absolute;left:-19px;bottom:-12px;width:20px;height:20px;border-radius:50%;background:#fff;color:#2F6B12;font-style:normal;font-weight:900;font-size:17px;line-height:21px;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.3);text-shadow:none;pointer-events:none}',
    '.etm-sheet .vat{color:' + C.mute + ';font-size:11.5px;margin-top:4px}.etm-sheet .acts{display:flex;gap:10px;margin-top:16px}.etm-sheet .etm-add{flex:1;height:52px;font-size:15.5px;border-radius:14px}',
    '.etm-sheet .box .etm-x.qx{position:absolute;top:12px;left:12px;z-index:2}.etm-sheet .qv{display:grid;grid-template-columns:110px 1fr;gap:16px;align-items:start}',
    '.etm-sheet .qi{background:#fff;border-radius:16px;display:flex;align-items:center;justify-content:center;aspect-ratio:1}.etm-sheet .qi img{width:100%!important;height:100%;object-fit:contain;border-radius:16px}',
    '.etm-sheet .qd h4{margin:0 0 8px;font-size:16px;line-height:1.5;font-weight:700;padding-left:40px}.etm-sheet .qd .etm-now{font-size:20px}',
    '.etm-sheet .qs{margin:12px 0 0;padding:0 18px 0 0;color:' + C.ink + ';font-size:13px;line-height:1.7}.etm-sheet .qs li{margin:0 0 2px}.etm-sheet .qs li.sk{list-style:none;height:12px;border-radius:6px;background:#ECEFE8;margin:6px 0}',
    '.etm-sheet .acts{display:flex;gap:10px;margin-top:16px;align-items:stretch}.etm-qty,.etm-sheet .qty{display:flex;align-items:center;border:1px solid ' + C.line + ';border-radius:14px;overflow:hidden;flex:none}',
    '.etm-sheet .qty button{width:44px;height:50px;border:0;background:#fff;font-size:20px;cursor:pointer;color:' + C.ink + '}.etm-sheet .qty span{min-width:28px;text-align:center;font-weight:700}',
    '.etm-sheet .qlink{display:inline-block;margin-top:12px;color:' + C.green + '!important;font-weight:700;font-size:13.5px;text-decoration:none!important}',
    '@media (max-width:899px){.etm-sheet .qv{grid-template-columns:1fr}.etm-sheet .qi{max-height:220px;aspect-ratio:auto;height:220px}.etm-sheet .qd h4{padding-left:0}}',
    // r6: phone landscape (max-height 500px): the quick view puts the picture beside the text, capped at 35vh, so the title, price and buy button show on open
    '@media (max-height:500px){.etm-sheet .qi{max-height:35vh}}@media (max-height:500px) and (max-width:899px){.etm-sheet .box{max-height:calc(100vh - 8px);max-width:min(760px,100vw);padding-top:6px}.etm-sheet .etm-grab{margin-bottom:6px}.etm-sheet .box .qv{grid-template-columns:minmax(0,30%) minmax(0,1fr)!important;gap:14px}.etm-sheet .qi{height:35vh;aspect-ratio:auto}.etm-sheet .qd .pz{margin:0 0 4px;padding-left:44px}.etm-sheet .qd h4{margin:0 0 6px;font-size:15.5px}}',
    '@media (min-width:900px){.etm-sheet .box{top:50%;bottom:auto;left:50%;right:auto;transform:translate(-50%,-50%);width:min(820px,92vw);max-width:none;border-radius:22px;padding:26px;animation:etmfade .2s}.etm-sheet .etm-grab{display:none}.etm-sheet .qv{grid-template-columns:330px 1fr;gap:26px}}',
    '.etm-sec{height:50px;padding:0 16px;border-radius:14px;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + '!important;font-size:14px;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none!important;white-space:nowrap}',
    '.etm-drw .box{position:absolute;top:0;bottom:0;right:0;width:min(420px,100%);background:#fff;display:flex;flex-direction:column;animation:etmin .34s cubic-bezier(.05,.7,.1,1);box-shadow:-8px 0 30px rgba(0,0,0,.2)}',
    '.etm-drw .hd{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid ' + C.line + '}.etm-drw .hd b{font-size:16px}',
    '.etm-drw .sr{margin:12px 16px 4px;display:flex;align-items:center;gap:8px;border:1px solid ' + C.line + ';border-radius:12px;padding:0 12px;height:44px;color:' + C.mute + '}.etm-drw .sr input{border:0;outline:0;flex:1;font:inherit;font-size:14px;background:transparent;min-width:0}',
    '.etm-drw .bd{overflow:auto;padding:8px 16px 24px;flex:1}.etm-drw h5{margin:14px 0 8px;font-size:13px;color:' + C.green + ';display:flex;justify-content:space-between;align-items:center}.etm-drw h5 button{border:0;background:none;color:' + C.pink + ';font-size:12px;cursor:pointer}',
    '.etm-drw .etm-items{display:flex;flex-direction:column;gap:8px}.etm-x{width:44px;height:44px;border-radius:50%;border:1px solid ' + C.line + ';background:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;color:' + C.ink + '}',
    '.etm-lb .box{position:absolute;inset:0;display:flex;flex-direction:column}.etm-lb .hd{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;background:rgba(20,20,20,.8);color:#fff;position:relative;z-index:2}',
    '.etm-lb .hd .grp{display:flex;gap:8px}.etm-lb .hd button{width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:20px}',
    '.etm-lb .sc{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;position:relative;z-index:1}.etm-lb .pg{margin:0 auto}',
    '.etm-toast{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:100000;background:' + C.ink + ';color:#fff;border-radius:14px;padding:10px 14px;display:flex;gap:12px;align-items:center;font-size:13.5px;box-shadow:0 8px 24px rgba(0,0,0,.25);direction:rtl;animation:etmup2 .25s ease;max-width:calc(100% - 32px)}',
    '.etm-toast{min-width:min(300px,calc(100% - 32px))}.etm-toast.top{bottom:auto;top:calc(14px + env(safe-area-inset-top));animation:etmfade .2s}.etm-sheet .box:focus,.etm-drw .box:focus,.etm-lb .box:focus{outline:none}',
    '.etm-hs.d-bl .etm-dot{top:auto;bottom:6px}.etm-hs.d-br .etm-dot{top:auto;bottom:6px;left:auto;right:6px}.etm-hs.d-tr .etm-dot{left:auto;right:6px}',
    '.etm-hs.etm-k-goto .etm-dot{left:4px!important;top:50%!important;margin:-11px 0 0!important;width:22px!important;height:22px!important}.etm-hs.etm-k-goto .etm-dot svg{width:14px;height:14px}',
    '.etm-it .nm{-webkit-line-clamp:3}.etm-pg .etm-it .etm-add.view,.etm-side .etm-it .etm-add.view{width:44px;padding:0;font-size:0;gap:0}.etm-pg .etm-it .etm-add.view svg,.etm-side .etm-it .etm-add.view svg{width:19px;height:19px}',
    '.etm-drw h5 button{color:' + C.green + '!important;font-weight:700;min-height:44px;padding:0 6px}.etm-ttl small{color:' + C.green + '!important}.etm-hs.hl:before{border-color:' + C.green + '!important;background:rgba(47,107,18,.08)!important}',
    '.etm-drw .sr{height:48px}.etm-drw .sr input{height:44px}.etm-drw .sr input::-webkit-search-cancel-button{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:#E6E8DC url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23566459%27 stroke-width=%273%27%3E%3Cpath d=%27M18 6 6 18M6 6l12 12%27/%3E%3C/svg%3E") center/10px no-repeat;cursor:pointer}',
    '.etm-off{color:var(--et-sale)!important}@media (max-width:899px){.etm{padding-bottom:70px}}',
    '@media (prefers-reduced-motion:reduce){.etm-fnav,.etm-toast{transition:none!important;animation:none!important}}',
    '.etm-pr,del.etm-was{position:relative}.etm-sr{position:absolute!important;top:0;left:0;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}del.etm-was{text-decoration:line-through}',
    '.etm-hs:focus-visible{outline:3px solid ' + C.green + ';outline-offset:2px;border-radius:12px}.etm-drw .sr:focus-within{border-color:' + C.green + ';box-shadow:0 0 0 3px rgba(47,107,18,.25)}',
    '@media (max-width:480px){.etm-pg .etm-it,.etm-lstd .etm-it,.etm-drw .etm-it{flex-wrap:wrap;row-gap:8px}.etm-pg .etm-it .tx,.etm-lstd .etm-it .tx,.etm-drw .etm-it .tx{flex:1 1 calc(100% - 80px)}.etm-pg .etm-it .etm-add,.etm-lstd .etm-it .etm-add,.etm-drw .etm-it .etm-add{flex:1;width:auto!important;font-size:13px!important;gap:5px!important;padding:0 10px!important}.etm-pg .etm-it{flex:0 0 78%}.etm-it .nm{-webkit-line-clamp:2}}',
    '.etm-it.hl,.etm-it:hover{border-color:' + C.green + '!important;box-shadow:0 6px 18px rgba(47,107,18,.12)!important}',
    '@media (max-width:899px){.etm-toast:not(.top){bottom:calc(78px + var(--etm-bb,0px) + env(safe-area-inset-bottom))}}',
    '.etm-sheet .qd{min-width:0}@media (max-width:899px){.etm-sheet .qv{grid-template-columns:minmax(0,1fr)!important}}@media (min-width:900px){.etm-sheet .qv{grid-template-columns:330px minmax(0,1fr)!important}}',
    '.etm-chip2{width:52px!important;overflow:visible!important}.etm-chip2 em{display:block;font-style:normal;font-size:10px;line-height:1.3;color:' + C.ink + ';text-align:center;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.etm-chip2 img{border-radius:6px}',
    '.etm-hs.etm-k-store .etm-dot{top:auto;bottom:-14px;left:50%;margin-left:-17px}.etm-chip2 span{bottom:20px!important}.etm-chips{padding-bottom:14px!important}.etm-lstd .etm-it{padding-left:9px!important}',
    '@media (max-width:899px){body.etm-onstore .etm-fnav{bottom:calc(76px + var(--etm-bb,0px) + env(safe-area-inset-bottom))}body.etm-onstore .etm-toast:not(.top){bottom:calc(140px + var(--etm-bb,0px) + env(safe-area-inset-bottom))}}',
    '.etm-pg .etm-items{-webkit-mask-image:linear-gradient(to left,#000 94%,transparent);mask-image:linear-gradient(to left,#000 94%,transparent)}.etm-it .nm{min-height:44px;display:-webkit-box}',
    '.etm-it .nm{line-height:22px!important;min-height:44px}.etm-drw .etm-it .nm{min-height:0}',
    '.etm-lb .etm-bg{background:rgba(12,14,13,.94)!important}.etm-lb .hd button[data-z="x"]{background:#fff!important;color:' + C.ink + '!important}',
    '.etm-dot{width:28px!important;height:28px!important;box-shadow:0 0 0 1.5px ' + C.green + ',0 2px 6px rgba(0,0,0,.22)!important}.etm-dot svg{width:18px!important;height:18px!important}@media (max-width:420px){.etm-dot{width:26px!important;height:26px!important}.etm-dot svg{width:16px!important;height:16px!important}}',
    '.etm-hs.etm-k-store .etm-dot{bottom:-24px!important}',
    '.etm-side .etm-it{flex-wrap:wrap}.etm-side .etm-it .tx{flex:1 1 calc(100% - 76px)}.etm-side .etm-it .etm-add{flex:1;width:auto!important;font-size:13px!important;gap:5px!important;padding:0 10px!important}',
    '.etm-sib .it .etm-now{font-size:14px;color:var(--et-price);font-weight:800}.etm-sibwrap.scrolls:not(.end) .etm-sibrow{-webkit-mask-image:linear-gradient(to left,#000 85%,transparent);mask-image:linear-gradient(to left,#000 85%,transparent)}',
    '.etm-add,.etm-start,.etm-sheet .etm-add,.etm-lstd .ft .etm-add,.etm-wa{border-radius:12px!important}',
    '.etm-wa svg{color:#25d366}.etm-wa:hover{background:' + C.green2 + '}',
    '.etm-sheet .soon{display:inline-block;margin-top:8px;padding:3px 10px;border-radius:999px;background:' + C.pink2 + ';color:var(--et-sale);font-weight:700;font-size:12px;line-height:18px}',
    '.etm-th:focus-visible,.etm-arrow:focus-visible,.etm-chip2:focus-visible,.etm-sv:focus-visible,.etm-start:focus-visible,.etm-wa:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(47,107,18,.35)}',
    '.etm-chip2 em{font-size:11px!important}.etm-chip2{opacity:1!important}.etm-chip2:not(.on) img{opacity:.6}.etm-side>p{text-wrap:balance}',
    '.etm-sv.on svg,.etm-x.qh.on svg{animation:etmlike .28s cubic-bezier(.2,0,0,1)}@keyframes etmlike{50%{transform:scale(1.25)}}',
    '.etm-sheet.closing,.etm-drw.closing{display:block}.etm-sheet.closing .box{animation:etmdown .2s cubic-bezier(.3,0,1,1) forwards}.etm-drw.closing .box{animation:etmout .2s cubic-bezier(.3,0,1,1) forwards}.etm-sheet.closing .etm-bg,.etm-drw.closing .etm-bg{animation:etmfadeout .2s forwards}',
    '@keyframes etmdown{to{transform:translateY(100%)}}@keyframes etmout{to{transform:translateX(100%)}}@keyframes etmfadeout{to{opacity:0}}@media (min-width:900px){.etm-sheet.closing .box{animation:etmfadeout .18s forwards}}',
    '.etm-sheet .box .etm-x.qh:focus-visible,.etm-sib .it:focus-visible,.etm-it .nm:focus-visible,.etm-sheet .qty button:focus-visible,.etm-lb .hd button:focus-visible,.etm-toast button:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(47,107,18,.35)!important}',
    '.etm-sibwrap{position:relative}.etm-sibnav{display:none;position:absolute;top:50%;margin-top:-22px;width:44px;height:44px;border-radius:50%;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.14);z-index:2;transition:opacity .15s,color .15s}.etm-sibnav:hover{color:' + C.green + ';border-color:' + C.green + '}.etm-sibnav[disabled]{opacity:0;pointer-events:none}.etm-sibnav.prev{right:-8px}.etm-sibnav.next{left:-8px}.etm-sibwrap.scrolls .etm-sibnav{display:flex}.etm-sibnav:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(47,107,18,.35)}',
    '.etm-sib{margin-top:16px;border-top:1px solid ' + C.line + ';padding-top:12px}.etm-sib h5{margin:0 0 8px;font-size:13.5px;color:' + C.green + '}.etm-sib .etm-sibrow{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px}.etm-sib .etm-sibrow::-webkit-scrollbar{display:none}',
    '.etm-var{margin:2px 0 12px}.etm-var h5{margin:0 0 6px;font-size:13px;color:' + C.green + '}.etm-var .vr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.etm-var .vc{display:flex;align-items:center;gap:8px;min-height:52px;border:1.5px solid ' + C.line + ';border-radius:12px;background:#fff;padding:6px 8px;cursor:pointer;font:inherit;font-size:12.5px;line-height:1.4;text-align:right;color:' + C.ink + '}.etm-var .vc img{width:40px!important;height:40px;object-fit:contain;flex:none}.etm-var .vc:hover{border-color:' + C.green + '}.etm-var .vc.on{border-color:' + C.green + ';box-shadow:0 0 0 2px rgba(47,107,18,.2);font-weight:700}.etm-var .vc:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(47,107,18,.35)}',
    '.etm-sib .it{flex:1 0 118px;max-width:180px;display:flex;flex-direction:column;gap:4px;text-align:right;border:1px solid ' + C.line + ';border-radius:14px;background:#fff;padding:8px;cursor:pointer;font:inherit}.etm-sib .it img{width:64px!important;height:64px;object-fit:contain;align-self:center}.etm-sib .it span{font-size:12px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:' + C.ink + '}.etm-sib .it b{font-weight:400}.etm-sib .it .etm-was,.etm-sib .it .etm-off{display:none}',
    '.etm-lstd .ft .sv{background:' + C.green2 + ';color:' + C.green + ';font-weight:700;font-size:13.5px;border-radius:12px;padding:8px 12px;text-align:center}',
    '.etm-start{display:flex;align-items:center;justify-content:center;gap:6px;margin:0 12px 14px;width:calc(100% - 24px);height:50px;border:0;border-radius:14px;background:' + C.green + ';color:#fff;font:inherit;font-weight:700;font-size:15.5px;cursor:pointer}.etm-start svg{width:20px;height:20px}',
    '.etm-toast button{color:#fff!important;font-weight:700;text-decoration:underline;background:none;border:0;cursor:pointer;font-size:13.5px;white-space:nowrap}',
    '@keyframes etmup{from{transform:translateY(100%)}to{transform:none}}@keyframes etmup2{from{transform:translate(-50%,20px);opacity:0}to{transform:translateX(-50%);opacity:1}}@keyframes etmin{from{transform:translateX(100%)}to{transform:none}}@keyframes etmfade{from{opacity:0}to{opacity:1}}',
    '.etm-lst{position:relative}.etm-badge{position:absolute;top:-4px;left:-4px;min-width:19px;height:19px;padding:0 5px;border-radius:10px;background:' + C.pink + ';color:#fff;font:700 11px/19px inherit;font-style:normal;text-align:center;box-shadow:0 0 0 2px #fff}.etm-badge.bump{animation:etmbump .35s cubic-bezier(.2,0,0,1)}@keyframes etmbump{40%{transform:scale(1.35)}}',
    '.etm-sv{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid ' + C.line + ';background:#fff;color:' + C.mute + ';display:flex;align-items:center;justify-content:center;cursor:pointer;transition:color .1s,background .1s,transform .1s}.etm-sv.on{color:' + C.pink + ';background:' + C.pink2 + ';border-color:' + C.pink2 + '}.etm-sv.on svg path{fill:currentColor}.etm-sv:active{transform:scale(.9)}',
    '.etm-sheet .box .etm-x.qh{position:absolute;top:12px;right:12px;left:auto;width:auto;padding:0 14px;gap:6px;border-radius:999px;font-weight:700;font-size:13.5px;z-index:2;color:' + C.ink + ';background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.08);transition:color .1s,transform .1s}.etm-sheet .box .etm-x.qh.on{color:' + C.pink + ';border-color:' + C.pink2 + ';background:' + C.pink2 + '}.etm-x.qh.on svg path{fill:currentColor}.etm-x.qh:active{transform:scale(.9)}',
    '.etm-lstd .box{display:flex;flex-direction:column}.etm-lstd .bd{flex:1;overflow:auto;padding:10px 16px}.etm-lstd .etm-it{position:relative;padding-left:40px}.etm-rm:after{content:"";position:absolute;inset:-8px}.etm-rm{position:absolute;left:8px;top:8px;width:28px;height:28px;border-radius:50%;border:0;background:#EFEFE4;color:' + C.mute + ';display:flex;align-items:center;justify-content:center;cursor:pointer}',
    '.etm-lstd .ft{border-top:1px solid ' + C.line + ';padding:12px 16px calc(14px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px}.etm-lstd .ft:empty{display:none}.etm-lstd .tt{display:flex;justify-content:space-between;align-items:baseline;font-size:13px;color:' + C.mute + '}.etm-lstd .tt b{font-size:18px;color:' + C.ink + '}',
    '.etm-lstd .ft .etm-add{height:50px;font-size:15px;border-radius:14px}.etm-wa{height:50px;border-radius:14px;border:0;background:#fff;border:1.5px solid ' + C.green + '!important;color:' + C.green + ';font-weight:800;font-size:15px;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}',
    '.etm-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:48px 24px;color:' + C.mute + '}.etm-empty svg{color:' + C.pink + ';opacity:.6}.etm-empty b{color:' + C.ink + ';font-size:16px}.etm-empty span{font-size:13.5px;line-height:1.7}',
    '.etm-note{text-align:center;color:' + C.mute + ';font-size:12px;margin:12px 0 0}',
    // price stamps: live HTML price laid over the printed roundel (diameter / position come from the page art, text scales with the page width)
    '.etm-stamp{position:absolute;z-index:3;width:calc(var(--d,.12)*100%);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);margin:0;padding:0;min-height:0!important;min-width:0!important;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:Tajawal,Tahoma,Arial,sans-serif;font-weight:800;font-size:max(13px,calc(var(--pw,360px)*var(--d,.12)*.36*var(--k,1)));line-height:1.08;text-shadow:0 1px 2px rgba(0,0,0,.35);text-align:center;direction:rtl;cursor:pointer;overflow:visible;-webkit-tap-highlight-color:transparent;outline:none}',
    '.etm-stamp:after{content:"";position:absolute;left:50%;top:50%;width:max(100%,44px);height:max(100%,44px);transform:translate(-50%,-50%);border-radius:50%}',
    '.etm-stamp .n{display:inline-flex;align-items:center;gap:.14em;white-space:nowrap}.etm-stamp bdi{unicode-bidi:isolate}.etm-stamp del{font-size:max(9px,.56em);font-weight:700;opacity:.88;text-decoration:line-through;text-decoration-thickness:.09em;line-height:1;white-space:nowrap}',
    '.etm-cur{display:inline-block;font-size:max(10px,.66em);font-weight:700;margin-inline-start:.28em;white-space:nowrap}',
    '.etm-stamp .b{font-size:max(8.5px,.46em);font-weight:800;line-height:1;background:rgba(255,255,255,.94);color:' + C.green + ';border-radius:99px;padding:.18em .55em;margin-top:.2em;text-shadow:none;white-space:nowrap}',
    '.etm-stamp:hover,.etm-stamp.hl{box-shadow:0 0 0 3px ' + C.green + ',0 3px 12px rgba(0,0,0,.35)}.etm-stamp:focus-visible{outline:3px solid ' + C.green + ';outline-offset:3px}',
    '.etm-seen .etm-stamp{animation:etmstamp .32s cubic-bezier(.34,1.56,.64,1) both}@keyframes etmstamp{from{transform:translate(-50%,-50%) scale(.6);opacity:0}to{transform:translate(-50%,-50%);opacity:1}}',
    '@media (prefers-reduced-motion:reduce){.etm-seen .etm-stamp{animation:none}}',

    // ---- R2 (design review r0: items 1,2,3,6,7,8,9,10 + art-director M6 tokens) ----
    '.etm,.etm-sheet,.etm-drw,.etm-lb,.etm-tipbox,.etm-toast,.etm-fnav,.etm-tnav{--et-primary:#2F6B12;--et-primary-strong:#234F0D;--et-primary-tint:#EDF3E4;--et-accent:#C2185B;--et-sale:#C2185B;--et-accent-tint:#FBE7EF;--et-price:#234F0D;--et-bright:#70B020;--et-bg:#FBFAF5;--et-ink:#1C2416;--et-muted:#566052;--et-surface:#fff;--et-surface-2:#F6F5EC;--et-stage:#F3F2E8;--et-line:#E3E6DA;--et-line-strong:#B9BFAA;--et-shadow-1:0 2px 8px rgba(28,36,22,.08);--et-shadow-2:0 12px 32px rgba(28,36,22,.20);--et-r-s:10px;--et-r-m:16px;--et-r-l:22px;font-family:Tajawal,Tahoma,Arial,sans-serif}',
    '.etm *,.etm-sheet *,.etm-drw *,.etm-tipbox *,.etm-toast *,.etm-fnav *,.etm-lb *{font-family:inherit}',
    '.etm-stage{background:radial-gradient(ellipse at center,#fff 0,var(--et-stage) 78%)}.etm-list{background:var(--et-stage);border-radius:var(--et-r-l);padding:8px 8px 1px}.etm-list .etm-pg{box-shadow:var(--et-shadow-1)}',
    // buttons: tonal in cards, solid only for the quick-view primary, the list primary and «ابدأ التسوّق»; the header "all products" is an outline
    '.etm-add{position:relative;height:40px;padding:0 14px;border-radius:var(--et-r-s)!important;background:var(--et-primary-tint);color:var(--et-primary);font-size:13px;font-weight:700}.etm-add:after{content:"";position:absolute;inset:-2px 0}.etm-add:hover{filter:none;background:#DDE9CF}.etm-add.ok,.etm-add.view{background:var(--et-primary-tint);color:var(--et-primary);border:0}.etm-add.br{background:#fff;color:var(--et-primary);border:1px solid var(--et-primary)}',
    '.etm-sheet .etm-add,.etm-lstd .ft .etm-add{background:var(--et-primary);color:#fff;font-weight:800}.etm-sheet .etm-add:hover,.etm-lstd .ft .etm-add:hover{background:var(--et-primary-strong)}.etm-sheet .etm-add.ok,.etm-sheet .etm-add.view,.etm-lstd .ft .etm-add.ok{background:var(--et-primary);color:#fff}.etm-sheet .etm-add.br{background:#fff;color:var(--et-primary)}.etm-sheet .etm-add[disabled]{background:#D4D6C8;color:var(--et-muted);opacity:1}',
    '.etm-start{background:var(--et-primary);font-weight:800}.etm-ic.pri{background:#fff;color:var(--et-primary);border:1.5px solid var(--et-primary);font-weight:700}.etm-ic.pri:hover{color:var(--et-primary-strong);filter:none;background:var(--et-primary-tint)}',
    '.etm-chip{font-size:13px}.etm-chip i{width:6px;height:6px}.etm-side h3,.etm-pg .etm-shop h3{color:var(--et-ink);font-weight:800}.etm-side h3{font-size:17px}.etm-pg .etm-shop h3{font-size:16px}.etm-drw h5,.etm-var h5,.etm-sib h5{color:var(--et-ink)}.etm-drw h5{font-size:14px;font-weight:800}',
    // price system (items 1, 2): one component, three sizes (S sibling strip + tooltip, M cards, L quick view)
    '.etm-pr{display:flex;align-items:center;flex-wrap:nowrap;gap:8px;min-width:0}.etm-now,.etm-was{font-variant-numeric:tabular-nums lining-nums}',
    '.etm-now{color:var(--et-price);font-weight:800;font-size:19px;line-height:24px;display:inline-flex;align-items:center;white-space:nowrap}.etm-was{color:var(--et-muted);font-size:13px;line-height:18px;font-weight:400;text-decoration:line-through;text-decoration-thickness:1.5px}',
    '.etm-off{display:inline-flex;align-items:center;gap:.3em;height:20px;padding:0 8px;border-radius:999px;background:var(--et-sale);color:#fff!important;font-size:12px;font-weight:700;line-height:20px;white-space:nowrap}',
    '@media (max-width:899px){.etm-now{font-size:20px}}',
    '.etm-tipbox .etm-now,.etm-sheet .qd .etm-sib .it .etm-now,.etm-sib .it .etm-now{font-size:16px;line-height:20px}.etm-tipbox .etm-was{font-size:12px}.etm-tipbox .etm-off{height:18px;line-height:18px;font-size:11px;padding:0 7px}',
    '.etm-sheet .qd .etm-now{font-size:26px;line-height:30px}.etm-sheet .qd .etm-was{font-size:15px;line-height:20px}.etm-sheet .qd .etm-off{height:24px;line-height:24px;font-size:13px;padding:0 10px}',
    '@media (min-width:900px){.etm-sheet .qd .etm-now{font-size:28px;line-height:32px}}',
    '@container (max-width:230px){.etm-it .etm-was{display:none}.etm-it .etm-off .l{display:none}}',
    '.etm-lstd .tt b{font-size:20px;line-height:24px}.etm-lstd .tt .etm-now{color:var(--et-ink)}',
    // cards (items 3, 6, 9): image + name / price / action, heart on the image, whole card opens the quick view
    '.etm-it{container-type:inline-size;position:relative;padding:12px;gap:12px;border:1px solid var(--et-line);border-radius:var(--et-r-m)}.etm-qv{cursor:pointer}',
    '.etm-it .nm{font-size:14px;line-height:21px!important;font-weight:400;min-height:44px;-webkit-line-clamp:2}.etm-drw .etm-it .nm{min-height:0}',
    '.etm-side .etm-it,.etm-pg .etm-it{--im:80px;display:grid;grid-template-columns:var(--im) minmax(0,1fr);grid-template-areas:"im nm" "im pz" "im ac";column-gap:12px;row-gap:6px;align-items:start;align-content:start}',
    '.etm-pg .etm-it{--im:88px}.etm-side .etm-it .tx,.etm-pg .etm-it .tx{display:contents}.etm-side .etm-it>a.im,.etm-pg .etm-it>a.im{grid-area:im}.etm-side .etm-it .nm,.etm-pg .etm-it .nm{grid-area:nm}.etm-side .etm-it .pz,.etm-pg .etm-it .pz{grid-area:pz;min-width:0}',
    '.etm-side .etm-it .etm-add,.etm-pg .etm-it .etm-add{grid-area:ac;justify-self:start;width:auto!important;flex:none;margin-top:2px;font-size:13px!important;gap:6px!important;padding:0 14px!important}.etm-side .etm-it .etm-add.view,.etm-pg .etm-it .etm-add.view{font-size:13px!important;gap:6px!important;width:auto!important;padding:0 14px!important}',
    '.etm-side .etm-it .etm-add.view svg,.etm-pg .etm-it .etm-add.view svg{width:16px;height:16px}',
    '.etm-side .etm-it img,.etm-pg .etm-it img{width:var(--im)!important;height:var(--im);border-radius:12px;background:#fff;mix-blend-mode:multiply}',
    '.etm-side .etm-it .etm-sv,.etm-pg .etm-it .etm-sv{position:absolute;top:18px;right:calc(12px + var(--im) - 38px);width:32px;height:32px;border:0;background:rgba(255,255,255,.94);box-shadow:var(--et-shadow-1);color:var(--et-muted);z-index:1}.etm-side .etm-it .etm-sv:after,.etm-pg .etm-it .etm-sv:after{content:"";position:absolute;inset:-6px;border-radius:50%}.etm-side .etm-it .etm-sv svg,.etm-pg .etm-it .etm-sv svg{width:17px;height:17px}',
    '.etm-sv.on,.etm-side .etm-it .etm-sv.on,.etm-pg .etm-it .etm-sv.on{color:var(--et-accent);background:var(--et-accent-tint)}.etm-empty svg{color:var(--et-accent)}',
    '@media (max-width:480px){.etm-pg .etm-it{flex:0 0 calc(75% - 12px);flex-wrap:nowrap;grid-template-areas:"im nm" "im pz" "ac ac"}.etm-pg .etm-it .etm-add{justify-self:stretch;width:100%!important;margin-top:0}}',
    '@media (min-width:481px) and (max-width:899px){.etm-pg .etm-it{flex:0 0 min(72%,340px)}}',
    '@media (max-width:360px){.etm-pg .etm-it{--im:84px;grid-template-columns:minmax(0,1fr);grid-template-areas:"im" "nm" "pz" "ac"}.etm-pg .etm-it>a.im{justify-self:center}.etm-pg .etm-it .etm-sv{right:14px}}',
    '.etm-it:hover,.etm-it.hl{box-shadow:0 8px 20px rgba(47,107,18,.12)!important}',
    // quick view (item 7)
    '.etm-sheet .qd .pz{margin:0 0 8px}.etm-sheet .qd h4{margin:0 0 10px;font-size:17px;line-height:1.45;font-weight:700;text-wrap:balance}@media (min-width:900px){.etm-sheet .qd h4{font-size:19px}.etm-sheet .qd .pz{padding-left:44px}}',
    '.etm-sheet .vat{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 4px;font-size:12px}.etm-sheet .vat .cx{display:inline-flex;align-items:center;min-height:24px;padding:0 10px;border-radius:999px;background:var(--et-surface-2);color:var(--et-muted);font-size:12px;font-weight:700;line-height:18px}.etm-sheet .vat .st{background:var(--et-primary-tint);color:var(--et-primary)}.etm-sheet .vat .soon{margin:0;background:var(--et-accent-tint);color:var(--et-sale);padding:0 10px;font-size:12px;line-height:18px}',
    '.etm-sheet .acts{align-items:stretch}.etm-sheet .acts .etm-add{font-size:16px;font-weight:800;padding:0 14px}.etm-sheet .box .etm-x.qh{position:relative;top:auto;right:auto;left:auto;flex:none;width:52px;height:52px;padding:0;border-radius:12px;border:1.5px solid var(--et-primary);background:#fff;color:var(--et-primary);box-shadow:none;justify-content:center}.etm-sheet .box .etm-x.qh.on{background:var(--et-accent-tint);border-color:var(--et-accent);color:var(--et-accent)}',
    '@media (max-width:420px){.etm-sheet .qty button{width:36px}.etm-sheet .acts{gap:8px}.etm-sheet .acts .etm-add{font-size:15px;padding:0 10px;gap:5px}}@media (max-width:359px){.etm-sheet .acts{flex-wrap:wrap}.etm-sheet .acts .qty{order:0;flex:1 0 100%;justify-content:space-between}.etm-sheet .acts .etm-add{order:1;flex:1 1 calc(100% - 60px)}.etm-sheet .acts .etm-x.qh{order:2}.etm-sheet .qty button{width:56px}}',
    // dots: one ring pulse the first time a page is seen (reuses etmring), reduced-motion safe
    '.etm-dot:after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 2px var(--et-primary);opacity:0}.etm-pulse .etm-dot:after{animation:etmring 1.4s .5s 2 ease-out both}@media (prefers-reduced-motion:reduce){.etm-pulse .etm-dot:after{animation:none}}',
    '.etm:fullscreen{background:#fff;padding:16px 20px;overflow:auto;max-width:none}',
    // ---- R3: sticky compact bar on phones, hit areas, dots ----
    '.etm-pgi{display:none}',
    '.etm-hs:after{content:"";position:absolute;top:calc(-1*var(--hx-t,0px));right:calc(-1*var(--hx-r,0px));bottom:calc(-1*var(--hx-b,0px));left:calc(-1*var(--hx-l,0px))}',
    // dots: 24 px solid green, white "+", 2 px white ring, centred on a bottom corner of the hotspot box (half outside it); the viewer's data picks the corner away from price stamps
    '.etm .etm-hs.etm-k-product .etm-dot,.etm .etm-hs.etm-k-store .etm-dot{width:24px!important;height:24px!important;margin:0;left:-12px;top:auto;right:auto;bottom:-12px;background:var(--et-primary)!important;color:#fff!important;box-shadow:0 0 0 2px #fff,0 2px 6px rgba(0,0,0,.3)!important;pointer-events:auto;cursor:pointer}',
    '.etm .etm-hs.etm-k-product .etm-dot svg,.etm .etm-hs.etm-k-store .etm-dot svg{width:15px!important;height:15px!important}',
    '.etm .etm-hs.etm-k-product.d-br .etm-dot{left:auto;right:-12px}.etm .etm-hs.etm-k-product.d-tl .etm-dot{top:-12px;bottom:auto}.etm .etm-hs.etm-k-product.d-tr .etm-dot{left:auto;right:-12px;top:-12px;bottom:auto}',
    '.etm .etm-hs.etm-k-store .etm-dot{left:50%;margin-left:-12px;bottom:-30px!important}',
    '.etm .etm-hs.etm-k-goto .etm-dot{box-shadow:0 0 0 2px #fff,0 2px 6px rgba(0,0,0,.3)!important}',
    '.etm-dot:after{box-shadow:0 0 0 2px var(--et-primary)}',
    '.etm-pg .etm-chips img,.etm-chip2 img{aspect-ratio:499/683}',
    '@media (max-width:899px){',
    '.etm{--etm-bar:52px}.etm-bar{display:contents}',
    '.etm-ttl{flex-direction:row;flex-wrap:wrap;align-items:center;gap:2px 8px;margin:4px 0 6px}.etm-ttl small{display:none}.etm-ttl b{font-size:15.5px;line-height:22px}.etm-ttl .etm-chip{font-size:12px;padding:2px 9px;line-height:18px;flex:none}.etm-ttl .etm-chip .nt{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    '.etm-acts{position:sticky;top:max(var(--etm-top,0px),env(safe-area-inset-top,0px));z-index:40;height:var(--etm-bar);padding:4px 0;gap:6px;align-items:center;background:#fff;box-shadow:0 0 0 100vmax #fff;clip-path:inset(0 -100vmax)}',
    '.etm-acts:after{content:"";position:absolute;left:-100vmax;right:-100vmax;bottom:0;height:1px;background:var(--et-line)}',
    '.etm-acts .etm-ic{height:44px;font-size:13px;padding:0 12px;gap:5px}.etm-acts .etm-ic.pri .ct{display:none}.etm-acts .etm-lst{width:auto;padding:0 12px}.etm-acts .etm-lst span{display:inline}',
    '.etm-acts .etm-pgi{display:inline-flex;align-items:center;margin-inline-start:auto;padding:0 6px;min-height:44px;min-width:44px;font:inherit;font-size:13px;font-weight:800;color:var(--et-primary);background:none;border:0;white-space:nowrap;font-variant-numeric:tabular-nums;cursor:pointer}.etm-acts .etm-pgi svg{margin-inline-start:1px;width:12px;height:12px}@media (max-width:899px){.etm-acts{gap:6px}.etm-acts .etm-ic span{white-space:nowrap}.etm-acts .etm-pgi{padding:0 2px;font-size:12.5px}}@media (max-width:359px){.etm-acts .etm-ic.pri .ct{display:none}}',
    '.etm-secm{position:fixed;z-index:99990;inset-inline-end:12px;width:min(300px,calc(100vw - 24px));max-height:70vh;overflow:auto;background:#fff;border-radius:16px;box-shadow:0 12px 32px rgba(0,0,0,.22);padding:6px;direction:rtl;font-family:Tajawal,Tahoma,Arial,sans-serif}.etm-secm[hidden]{display:none}',
    '.etm-secm button{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:44px;padding:0 12px;border:0;border-radius:10px;background:none;font:inherit;font-size:14.5px;font-weight:700;color:#1C2416;cursor:pointer;text-align:right}.etm-secm button.on{background:var(--et-primary-tint,#EDF3E4);color:var(--et-primary,#2F6B12)}.etm-secm em{font-style:normal;font-size:12.5px;color:#4A5A50}',
    '.etm-secx{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:6px}.etm-secx button{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid #DADDCE;background:#fff;font:inherit;font-size:13.5px;font-weight:700;color:#2F6B12;cursor:pointer}',
    '.etm-pg{scroll-margin-top:calc(var(--etm-top,0px) + var(--etm-bar) + 8px)}',
    '.etm-list{padding:4px 8px 1px;margin-top:0}.etm-chips{padding:2px 2px 6px!important;gap:4px}.etm-chip2{flex:1 1 0!important;width:auto!important;min-width:34px;max-width:46px}.etm-chip2 em{display:none!important}.etm-chip2 span{bottom:2px!important;font-size:9.5px;line-height:13px;padding:0 4px}',
    '}',
    '@media (max-width:359px){.etm-acts .etm-lst span{display:none}.etm-acts .etm-lst{width:44px;padding:0}.etm-acts .etm-ic{padding:0 10px}}',
    // ---- R4 ----
    '.etm-stamp del{font-size:max(11px,.56em);opacity:1}.etm-stamp.dk{text-shadow:none}.etm-stamp:before{content:"";position:absolute;inset:-3px;border-radius:50%;border:1.5px solid rgba(47,107,18,.55);opacity:0;pointer-events:none}.etm-pulse .etm-stamp.pls:before{animation:etmpls 1.2s var(--dl,.5s) 1 ease-out}',
    '@keyframes etmpls{0%{transform:scale(.95);opacity:.9}100%{transform:scale(1.5);opacity:0}}',
    '.etm-lb .etm-hs.has-stamp .etm-dot,.etm .etm-hs.has-stamp .etm-dot{display:none}.etm-dot:after{box-shadow:0 0 0 1.5px rgba(47,107,18,.5)}.etm-pulse .etm-dot:after{animation:none}.etm-pulse .etm-dot.pls:after{animation:etmpls 1.2s var(--dl,.5s) 1 ease-out}',
    '@media (max-width:420px){.etm .etm-hs.etm-k-store .etm-dot,.etm .etm-hs.etm-k-goto .etm-dot{width:22px!important;height:22px!important}.etm .etm-hs.etm-k-store .etm-dot{margin-left:-11px}.etm .etm-hs.etm-k-store .etm-dot svg,.etm .etm-hs.etm-k-goto .etm-dot svg{width:13px!important;height:13px!important}}',
    '.etm-sheet .vat .cx,.etm-acts .etm-pgi{gap:.3em}',
    '.etm-pg .etm-it .nm{-webkit-line-clamp:3;min-height:66px;font-size:14px;line-height:22px!important}',
    '.etm-goals{padding:12px 12px 14px;border-top:1px solid var(--et-line)}.etm-goals h3{margin:0 0 10px;font-size:16px;font-weight:800;color:var(--et-ink)}.etm-goals .gl{display:flex;flex-direction:column;gap:8px}',
    '.etm-goals .gc{display:flex;align-items:center;gap:10px;min-height:48px;width:100%;padding:6px 12px;border:1px solid var(--et-line);border-radius:var(--et-r-m);background:#fff;font:inherit;color:var(--et-ink);text-align:right;cursor:pointer;-webkit-tap-highlight-color:transparent}.etm-goals .gc:active{background:var(--et-primary-tint)}.etm-goals .gc:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(47,107,18,.35)}',
    '.etm-goals .gc b{flex:none;width:26px;height:26px;border-radius:50%;background:var(--et-primary-tint);color:var(--et-primary);display:inline-flex;align-items:center;justify-content:center;font-size:13px}.etm-goals .gc span{flex:1;min-width:0;font-size:14px;line-height:1.4;font-weight:700}.etm-goals .gc em{flex:none;font-style:normal;font-size:12px;font-weight:700;color:var(--et-primary);white-space:nowrap}',
    '@media (min-width:900px){.etm-bar{flex-wrap:nowrap;margin:0 0 8px}.etm-ttl{flex-direction:row;align-items:center;flex-wrap:wrap;gap:2px 12px}.etm-ttl b{font-size:19px}',
    '.etm-stage{padding:10px 54px}.etm-arrow{width:44px;height:44px}.etm-arrow.next{left:6px}.etm-arrow.prev{right:6px}.etm-thumbs{margin:12px 0 0;gap:6px;flex-wrap:nowrap}.etm-th{width:40px}.etm-dwrap{gap:12px}}',
    '@media (min-width:1280px){.etm-dwrap{grid-template-columns:minmax(0,1fr) 288px}.etm-side{padding:12px;max-height:var(--etm-sh,calc(100vh - var(--etm-top,90px) - 30px))}}',
    '@media (min-width:900px) and (max-height:959px){.etm-desk .etm-note{display:none}}',
    '.etm-side .etm-pr{flex-wrap:wrap;row-gap:2px}',
    '.etm .etm-hs.etm-k-store .etm-dot{top:-12px!important;bottom:auto!important}',   // above the QR, off the printed order / discount banners at the foot of the page
    '.etm-sheet.over{z-index:100000}',
    '.etm .etm-hs.etm-k-goto .etm-dot,.etm .etm-hs.etm-k-store .etm-dot{display:none!important}',
    // ---- R5: list filters / sort, share-one-offer, bundle contents, offer deep-link highlight ----
    '.etm-flt{display:flex;flex-wrap:wrap;gap:6px;padding:8px 16px 4px}.etm-flt button{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:44px;min-width:44px;padding:0 12px;border-radius:999px;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer}.etm-flt button[hidden]{display:none}.etm-flt em{font-style:normal;font-weight:400;font-size:12px;color:' + C.mute + '}.etm-flt button svg{flex:none}',
    '.etm-flt button[aria-pressed=true]{background:var(--et-primary);border-color:var(--et-primary);color:#fff}.etm-flt button[aria-pressed=true] em{color:#fff}.etm-flt button:focus-visible,.etm-qsh:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(47,107,18,.35)}',
    '.etm-sheet .qfoot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px;margin-top:8px}.etm-sheet .qfoot .qlink{margin:0;display:inline-flex;align-items:center;min-height:44px}.etm-qsh{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;margin-inline-start:auto;border-radius:999px;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';font-size:13px;font-weight:700;cursor:pointer}.etm-sheet .qfoot .qlink[style*="none"]+.etm-qsh{flex:1;justify-content:center}',
    '.etm-comps{margin-top:12px;border-top:1px solid ' + C.line + ';padding-top:12px}.etm-comps h5{margin:0 0 8px;font-size:13.5px;color:' + C.ink + '}.etm-comps ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.etm-comps li{display:flex;align-items:center;gap:10px;min-height:44px;font-size:13px;line-height:1.5}.etm-comps img{width:44px!important;height:44px;object-fit:contain;flex:none;border-radius:8px;background:#fff;border:1px solid ' + C.line + '}.etm-comps li span{flex:1;min-width:0}.etm-comps li b{flex:none;font-size:13px;color:var(--et-primary)}',
    '.etm-hs.etm-flash:before{border-color:var(--et-primary)!important;background:rgba(47,107,18,.14)!important}.etm-stamp.etm-flash,.etm-sheet .qv.etm-flash .qi{box-shadow:0 0 0 4px var(--et-primary),0 0 0 9px rgba(47,107,18,.28)}.etm-sheet .qv .qi{transition:box-shadow .4s}',
    '@media (prefers-reduced-motion:no-preference){.etm-hs.etm-flash:before,.etm-page .etm-stamp.etm-flash{animation:etmflash .6s ease-in-out 3 alternate}.etm-seen .etm-stamp.etm-flash{animation:etmstamp .32s both,etmflash .6s ease-in-out 3 alternate}}@keyframes etmflash{50%{box-shadow:0 0 0 8px rgba(47,107,18,.45)}}',
    // ---- R6: a goal whose page is already open (outline + panel cards), first-visit hint inside the page art ----
    '.etm-page.etm-here:after{content:"";position:absolute;inset:0;z-index:6;pointer-events:none;box-shadow:inset 0 0 0 4px var(--et-primary),inset 0 0 0 7px #fff}.etm-side .etm-it.etm-here{border-color:var(--et-primary)!important;background:var(--et-primary-tint);box-shadow:inset 0 0 0 2px var(--et-primary)!important}',
    '@media (prefers-reduced-motion:no-preference){.etm-page.etm-here:after{animation:etmhere 1.6s ease-in-out both}}@keyframes etmhere{0%{opacity:0}12%,35%{opacity:1}50%{opacity:.4}65%,85%{opacity:1}100%{opacity:0}}',
    '.etm-stamp.long{font-size:max(10.5px,calc(var(--pw,360px)*var(--d,.12)*.36*var(--k,1)))}.etm-stamp.long del{font-size:max(10px,.56em)}@media (max-width:340px){.etm-stamp.long{font-size:max(8.8px,calc(var(--pw,360px)*var(--d,.12)*.36*var(--k,1)))}}',
    '.etm-hint{position:absolute;left:12px;right:12px;margin:0 auto;width:fit-content;max-width:calc(100% - 24px);z-index:4;background:var(--et-ink);color:#fff;border-radius:14px;padding:9px 14px;font-size:13.5px;line-height:1.5;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.25);pointer-events:none;animation:etmfade .2s}',
    // ---- r1 polish: nothing sits on top of the page art or of a product ----
    '.etm-desk .etm-stage{padding-top:10px;padding-bottom:34px}.etm-desk .etm-pno{bottom:6px}',
    '.etm-side .etm-it,.etm-pg .etm-it{grid-template-areas:"im nm" "im pz" "hv ac"!important}.etm-side .etm-it>.etm-sv,.etm-pg .etm-it>.etm-sv{position:relative!important;top:auto!important;right:auto!important;grid-area:hv;justify-self:center;align-self:center;width:40px!important;height:40px!important;box-shadow:none;border:1px solid var(--et-line)}',
    '@media (max-width:360px){.etm-pg .etm-it{grid-template-areas:"im" "nm" "pz" "ac" "hv"!important}}',
    '.etm-stamp del{text-decoration-thickness:max(1.3px,.09em)}.etm-start{margin-top:12px}',
    '@media (max-width:420px){.etm-flt{gap:4px;padding-left:12px;padding-right:12px}.etm-flt button{padding:0 9px;font-size:12.5px}}',
    // ---- r1: «قريبًا», the offer date, print-sized stamps, tab order, phone / tablet widths, flip fallback ----
    '.etm .etm-hs.etm-k-soon{background:transparent;border:0;margin:0;padding:0;font:inherit;appearance:none;-webkit-appearance:none}',
    '.etm-tag{display:inline-flex;align-items:center;min-height:22px;padding:0 9px;border-radius:999px;border:1px solid #8A9279;color:#2E3A26;font-size:12px;font-weight:800;white-space:nowrap}.etm-it .pz .etm-tag{margin-top:4px}',
    '.etm-from{display:block;font-size:11.5px;line-height:1.5;color:var(--et-muted);font-weight:700}.etm-from bdi{white-space:nowrap}',
    '.etm-soonit{cursor:pointer}.etm-it>span.im{flex:none;display:block}.etm-it button.nm{background:none;border:0;padding:0;margin:0;text-align:right;font:inherit;font-weight:700;font-size:12.5px;line-height:1.45;color:var(--et-ink);cursor:pointer}.etm-pg .etm-soonit button.nm{font-size:14px;line-height:22px}',
    '.etm-na{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 4px;padding:10px 12px;border-radius:12px;background:#F3F2E8;color:#2E3A26;font-size:14px;font-weight:700}.etm-na b{display:inline-block;padding:1px 10px;border-radius:999px;border:1px solid #8A9279;background:#fff;font-size:12.5px}',
    '.etm-stamp{font-size:max(16px,calc(var(--pw,360px)*.0471))!important;text-shadow:none!important}.etm-stamp.long{font-size:max(15px,calc(var(--pw,360px)*.0471))!important}.etm-stamp.long .n{flex-direction:row;gap:.08em;line-height:1}.etm-stamp .n .c{font-size:max(10px,.66em);letter-spacing:0}.etm-stamp.long .n bdi{letter-spacing:-.03em}.etm-stamp del{font-size:max(10px,.62em)!important}',
    '.etm-stamp .cu{display:block;font-size:max(10px,.5em);font-weight:700;line-height:1;margin-top:.12em;letter-spacing:0;white-space:nowrap}.etm-stamp.xl{font-size:max(13px,calc(var(--pw,360px)*.0393))!important}',
    '.etm-dwrap{grid-template-areas:"stage" "thumbs" "side";row-gap:12px}.etm-main{grid-area:stage}.etm-side{grid-area:side}.etm-thumbs{grid-area:thumbs;margin:0}',
    '@media (min-width:1280px){.etm-dwrap{grid-template-areas:"stage side" "thumbs side";grid-template-rows:auto 1fr}.etm-side{grid-row:1/span 2}}',
    '@media (max-width:899px){.etm-pg,.etm-chips,.etm-note{max-width:560px;margin-left:auto;margin-right:auto}}',
    '.etm-tipline{margin:0;padding:9px 12px;background:var(--et-primary-tint);color:var(--et-primary-strong);font-size:13.5px;font-weight:700;text-align:center;line-height:1.5}',
    'body.etm-noflip .etm-desk{display:none!important}.etm.etm-noflip .etm-list{display:block!important;max-width:560px;margin:0 auto}body.etm-noflip .etm-fnav{display:flex!important}',
    // ---- r2: solid focus ring (>= 3:1), 44 px targets, the course term note ----
    '.etm :focus-visible,.etm-sheet :focus-visible,.etm-drw :focus-visible,.etm-lb :focus-visible,.etm-tipbox :focus-visible{outline:3px solid #2F6B12!important;outline-offset:2px!important;box-shadow:none!important}.etm-fnav :focus-visible{outline:3px solid #F4EB08!important;outline-offset:1px!important}',
    '.etm-hs:focus-visible{outline:3px solid #2F6B12!important;outline-offset:2px!important}',
    '@media (max-width:899px){.etm-chips{overflow-x:auto;scrollbar-width:none}.etm-chip2{flex:0 0 auto!important;width:44px!important;min-width:44px!important;max-width:none!important;min-height:58px}.etm-chip2 span{font-size:11.5px!important;line-height:15px!important;padding:0 5px!important;font-weight:800}}',
    '.etm-sheet .acts{flex-wrap:wrap}.etm-sheet .acts .tn{flex:1 0 100%;order:-1;margin:0;padding:6px 10px;border-radius:10px;background:#FFF7D6;color:#1C2416;font-size:13px;font-weight:800;line-height:1.45}.etm-term{margin:4px 0 10px;padding:8px 12px;border-radius:12px;background:#FFF7D6;color:#1C2416;font-size:14px;font-weight:700;line-height:1.5}',
    // ---- r7: phone page turning (swipe + arrows, one page at a time), the reading-mode toggle, edge-to-edge pages, safe areas ----
    '.etm-navrow{display:flex;align-items:stretch;gap:6px}.etm-navrow .etm-chips{flex:1;min-width:0}',
    '.etm-mode{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:62px;min-height:58px;margin:2px 0 6px;padding:4px 2px;border-radius:10px;border:1px solid var(--et-line-strong);background:#fff;color:var(--et-primary);font:inherit;font-size:11px;font-weight:800;line-height:1.25;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}.etm-mode svg{flex:none}.etm-mode:active{background:var(--et-primary-tint)}',
    '.etm-tnav{display:none}',
    '.etm-secm .md{border-top:1px solid var(--et-line)!important;margin-top:4px;color:var(--et-primary)!important;font-weight:800}',
    '@media (max-width:899px){',
    '.etm.etm-turn .etm-pg{display:none;margin-bottom:10px}.etm.etm-turn .etm-pg.cur{display:block}.etm.etm-turn .etm-list{overflow-x:hidden;overflow-x:clip;padding-bottom:calc(70px + var(--etm-bb,0px) + env(safe-area-inset-bottom))}',
    '.etm.etm-turn .etm-pg .etm-page{touch-action:pan-y pinch-zoom;-webkit-user-select:none;user-select:none}.etm.etm-turn .etm-pg.back{transition:transform .2s ease-out}',
    'body.etm-turning .etm-tnav{display:flex;position:fixed;left:0;right:0;bottom:var(--etm-bb,0px);z-index:9990;align-items:center;justify-content:space-between;gap:8px;direction:rtl;background:rgba(255,255,255,.97);border-top:1px solid var(--et-line);box-shadow:0 -4px 16px rgba(28,36,22,.08);padding:6px max(12px,env(safe-area-inset-right)) calc(6px + env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));font-family:Tajawal,Tahoma,Arial,sans-serif}',
    '.etm-tnav button{flex:none;width:48px;height:48px;border-radius:50%;border:1.5px solid var(--et-primary);background:#fff;color:var(--et-primary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent}.etm-tnav button.nx{background:var(--et-primary);color:#fff}.etm-tnav button:disabled{opacity:.3;cursor:default}',
    '.etm-tnav .mid{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px}.etm-tnav .ct{font-size:14px;font-weight:800;color:var(--et-ink);white-space:nowrap;font-variant-numeric:tabular-nums}.etm-tnav .ht{font-size:12px;font-weight:700;color:var(--et-muted);white-space:nowrap}',
    '.etm-tnav .dots{display:flex;gap:4px;align-items:center}.etm-tnav .dots[hidden]{display:none}.etm-tnav .dots i{width:6px;height:6px;border-radius:3px;background:var(--et-line-strong);transition:width .2s,background .2s}.etm-tnav .dots i.on{width:16px;background:var(--et-primary)}',
    'body.etm-turning .etm-toast:not(.top){bottom:calc(76px + var(--etm-bb,0px) + env(safe-area-inset-bottom))}body.etm-turning .etm-fnav{display:none!important}',
    '}',
    '@media (max-width:899px) and (max-height:500px){body.etm-turning .etm-tnav{padding-top:3px;padding-bottom:calc(3px + env(safe-area-inset-bottom))}.etm-tnav button{width:44px;height:44px}.etm-tnav .mid{flex-direction:row;gap:10px}.etm.etm-turn .etm-list{padding-bottom:calc(60px + var(--etm-bb,0px) + env(safe-area-inset-bottom))}}',
    '@media (prefers-reduced-motion:no-preference){.etm.etm-turn .etm-pg.in-next{animation:etmInNext .28s ease-out both}.etm.etm-turn .etm-pg.in-prev{animation:etmInPrev .28s ease-out both}}',
    '@keyframes etmInNext{from{transform:translateX(-42%);opacity:.15}to{transform:none;opacity:1}}@keyframes etmInPrev{from{transform:translateX(42%);opacity:.15}to{transform:none;opacity:1}}',
    // phones: the page art edge to edge (largest legible print: 10 px text at 320 px), clear of the notch in landscape
    '@media (max-width:599px){.etm{margin-left:calc(50% - 50vw);margin-right:calc(50% - 50vw)}.etm-ttl,.etm-acts{padding-left:16px!important;padding-right:16px!important}.etm-list{border-radius:0;padding-left:0!important;padding-right:0!important}.etm-list .etm-pg{border-radius:0}.etm-navrow{padding:0 10px}.etm-list>.etm-note{padding:0 12px}}',
    '.etm-acts{padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)}'
  ].join('');

  function load(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }

  /* ---------- prices: the printed offer from data/current.json. The page never calls the store (tools/check_links.py checks the store before publishing) ---------- */
  function priceOf(h) { return { now: h.price, old: h.old, live: false, stock: true, oos: false }; }
  var OOS_TXT = 'مش متوفر دلوقتي';
  function money(v) { return '<bdi>' + egp(v) + '</bdi><span class="etm-cur">جنيه</span>'; }   // digits, then the word «جنيه»
  var FROM = '';   // «20 ديسمبر» until the offers start, then empty
  function priceHTML(pr, noFrom) {
    var off = pr.old && pr.now && pr.old > pr.now ? Math.round((1 - pr.now / pr.old) * 100) : 0;
    return '<span class="etm-pr"><span class="etm-now">' + money(pr.now) + '</span>' + (pr.old ? '<del class="etm-was"><span class="etm-sr">بدل </span><bdi>' + egp(pr.old) + '</bdi></del>' : '') + (off ? '<span class="etm-off"><span class="l">وفّر </span><bdi>' + off + '%</bdi></span>' : '') + '</span>' + (pr.oos ? '<span class="etm-br">' + OOS_TXT + '</span>' : '') + (FROM && !noFrom ? '<span class="etm-from">العرض من <bdi>' + FROM + '</bdi></span>' : '');
  }

  function mount(box, data) {
    ED = data;   // R4: the reserved height stays (the phone list and the desktop stage are both taller than it), so nothing below the magazine moves when it mounts
    try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (x) {}
    // a «dup» hotspot repeats an offer on a second page (the cover): same id for saving / links, listed once
    (data.hotspots || []).forEach(function (h) { if (h.dup) { h.id = h.dup; h.isDup = true; } });
    if (!ON_STORE) (data.hotspots || []).forEach(function (h) { if (h.url) h.url = utm(h.url, h.id); (h.variants || []).forEach(function (v) { if (v.url) v.url = utm(v.url, v.utm || h.id); }); });
    var srcs = data.pages;
    var end = data.valid_to ? new Date(data.valid_to + 'T23:59:59+02:00') : null, expired = !!end && new Date() > end;   // no end date: these are the store's current prices, so the products and links never switch off
    var isLive = !expired, N = srcs.length, byPage = {}, R = data.ratio || 1.369;
    if (isLive) data.hotspots.forEach(function (h) { (byPage[h.page] = byPage[h.page] || []).push(h); });
    var allProducts = isLive ? data.hotspots.filter(function (h) { return h.kind === 'product' && !h.isDup; }) : [];
    function isOffer(h) { return h.kind === 'product' || h.kind === 'soon'; }
    function liveFirst(a) { return a.filter(function (h) { return h.kind === 'product'; }).concat(a.filter(function (h) { return h.kind === 'soon'; })); }
    var allOffers = isLive ? data.hotspots.filter(function (h) { return isOffer(h) && !h.isDup; }) : [], ALL = {};
    allOffers.forEach(function (h) { ALL[h.id] = h; });
    var SOON_TXT = 'لسه مش متاح في المتجر';
    function said(h) {   // the offer as one spoken line: name, price, old price, availability
      var pr = priceOf(h, null);
      return h.title + '، السعر ' + egp(pr.now) + ' جنيه' + (pr.old ? '، بدل ' + egp(pr.old) + ' جنيه' : '') + (h.kind === 'soon' ? '، قريبًا: ' + SOON_TXT : pr.oos ? '، ' + OOS_TXT : '، متاح في المتجر' + (FROM ? '، العرض من ' + FROM : '')) + (h.sale_until ? '، السعر لحد ' + h.sale_until : '');
    }
    if (!document.getElementById('etm-css')) { var st = el('style'); st.id = 'etm-css'; st.textContent = CSS; document.head.appendChild(st); }
    document.body.classList.add('etm-on'); if (ON_STORE) document.body.classList.add('etm-onstore');
    var touch = window.matchMedia('(hover: none)').matches;
    var daysLeft = end ? Math.ceil((end - new Date()) / 864e5) : 999;
    var PRICE_TXT = 'السعر المعتمد هو سعر المتجر وقت الطلب';
    var start = data.valid_from ? new Date(data.valid_from + 'T00:00:00+02:00') : null, notYet = start && new Date() < start;
    var startTxt = start ? start.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' }) : '';
    FROM = isLive && notYet ? startTxt : '';
    var chipTxt = !isLive ? (expired ? 'العدد ده خلص' : esc(data.note)) : 'أسعار المتجر الحالية';
    var root = el('div', 'etm');
    root.innerHTML = '<div class="etm-bar"><div class="etm-ttl">' + (ON_STORE ? '<small>مجلة عطارة شوب</small>' : '') + '<b>' + esc(data.name) + '</b><span class="etm-chip' + (isLive && !notYet && daysLeft <= 8 ? ' urgent' : '') + '"><i></i>' + chipTxt + (isLive ? '<span class="nt"> · ' + esc(data.note) + '</span>' : '') + '</span></div>' +
      '<div class="etm-acts">' + (allOffers.length ? '<button type="button" class="etm-ic pri" data-a="all">' + I.list + '<span>كل المنتجات <bdi class="ct">(' + allOffers.length + ')</bdi></span></button>' : '') +
      '<button type="button" class="etm-ic etm-lst" data-a="list" aria-label="قائمتي">' + I.heart + '<span>قائمتي</span><em class="etm-badge" hidden>0</em></button>' +
      '<button type="button" class="etm-ic" data-a="share" aria-label="مشاركة">' + I.share + '<span>مشاركة</span></button><button type="button" class="etm-ic full" data-a="full" aria-label="ملء الشاشة">' + I.full + '<span>ملء الشاشة</span></button><button type="button" class="etm-pgi" aria-haspopup="true" aria-expanded="false" aria-label="الأقسام، الصفحة 1 من ' + N + '">ص <bdi dir="ltr">1/' + N + '</bdi><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div>';

    var toastT = null;
    var LIVE_RGN = el('div', 'etm-sr'); LIVE_RGN.setAttribute('role', 'status'); LIVE_RGN.setAttribute('aria-live', 'polite'); document.body.appendChild(LIVE_RGN);
    function toast(html) { var t = document.querySelector('.etm-toast'); if (t) t.remove(); t = el('div', 'etm-toast', html); LIVE_RGN.textContent = ''; setTimeout(function () { LIVE_RGN.textContent = [].map.call(t.children, function (c) { return c.textContent.trim(); }).join('، '); }, 60); if (anyOpen()) t.classList.add('top'); document.body.appendChild(t); document.body.classList.add('etm-toasting'); clearTimeout(toastT); toastT = setTimeout(function () { t.remove(); document.body.classList.remove('etm-toasting'); }, 4500); return t; }
    function untoast() { var t = document.querySelector('.etm-toast'); if (t) t.remove(); var n = document.querySelector('.etm-hint'); if (n) n.remove(); document.body.classList.remove('etm-toasting'); }
    var tip = el('div', 'etm-tipbox'); tip.setAttribute('role', 'group'); tip.setAttribute('aria-label', 'معاينة المنتج'); document.body.appendChild(tip);
    function tipShow(h, a) {
      clearTimeout(tipT);
      if (tip.__h === h.id && tip.className.indexOf('on') > -1) return;
      tip.innerHTML = '<div class="tp">' + (h.img ? '<img src="' + esc(h.img) + '" alt="" width="56" height="56">' : '') + '<span><b>' + esc(h.title) + '</b><span class="pz">' + priceHTML(priceOf(h)) + '</span></span></div>' +
        '<div class="tb"><a class="etm-add view" href="' + esc(h.url) + '">' + I.bag + ' اطلبه من المتجر</a><button type="button" class="etm-sec">التفاصيل</button></div>';
      var tb = tip.querySelector('.etm-add'); newTab(tb); var multi = h.variants && h.variants.length > 1;
      if (multi) { tb.className = 'etm-add'; tb.removeAttribute('href'); tb.innerHTML = 'اختار من <bdi>' + h.variants.length + '</bdi> أنواع'; tb.onclick = function () { openSheet(h, 'tooltip', tip.__a); }; }
      else tb.onclick = function (ev) { track('select_promotion', { promotion_name: 'etara-magazine', promotion_id: h.id, creative_slot: 'tooltip', item_name: h.title, magazine_page: h.page, _h: h }, true); };   // a real link: the browser follows it, so the GA4 linker can carry the visitor over
      tip.querySelector('.etm-sec').onclick = function () { openSheet(h, 'tooltip', tip.__a); };
      tip.__h = h.id; tip.__a = a; tip.className = 'etm-tipbox on';
      var r = a.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight, vw = window.innerWidth, gap = 10;
      var x = Math.max(8, Math.min(vw - tw - 8, r.left + r.width / 2 - tw / 2)), y = r.top - th + 4;
      if (y < (stickyTop() || 0) + 8) y = r.bottom - 4;   // overlap the product edge a little so the pointer can move onto the card   // no room above: show it under the product
      tip.style.left = Math.round(x) + 'px'; tip.style.top = Math.round(y) + 'px';
    }
    var tipT = null;
    function tipHide(now) { clearTimeout(tipT); tipT = setTimeout(function () { tip.className = 'etm-tipbox'; tip.__h = null; }, now === true ? 0 : 220); }
    tip.addEventListener('mouseenter', function () { clearTimeout(tipT); }); tip.addEventListener('mouseleave', tipHide);
    window.addEventListener('scroll', function () { tipHide(true); }, { passive: true });
    function hl(id, on) { [].forEach.call(document.querySelectorAll('[data-h="' + id + '"]'), function (e) { e.classList.toggle('hl', on); }); }
    function soonItem(h, slot) {
      var d = el('div', 'etm-it etm-qv etm-soonit'); d.setAttribute('data-h', h.id);
      d.innerHTML = '<span class="im">' + (h.img ? '<img src="' + esc(h.img) + '" alt="" width="88" height="88" loading="lazy">' : '') + '</span><div class="tx"><button type="button" class="nm" aria-haspopup="dialog">' + esc(h.title) + '</button><div class="pz">' + priceHTML(priceOf(h, null), true) + '<span class="etm-tag">قريبًا</span></div></div>';
      d.addEventListener('click', function () { openSheet(h, slot, d.querySelector('.nm')); });
      return d;
    }
    function item(h, slot) {
      if (h.kind === 'soon') return soonItem(h, slot);
      var QV = slot === 'spread_panel' || slot === 'cover_top_offers' || /_strip$/.test(slot) || slot === 'drawer' || slot === 'list';   // side panel, phone strip, «كل المنتجات» (+ search) and «قائمتي»: the card body opens the quick view; its CTA is the exit to the store
      var d = el('div', 'etm-it' + (QV ? ' etm-qv' : '')); d.setAttribute('data-h', h.id);
      setTimeout(function () { var nm = d.querySelector('a.nm'); if (nm && d.querySelector('.etm-add')) nm.tabIndex = -1; }, 0);
      d.innerHTML = '<a class="im" href="' + esc(h.url) + '" tabindex="-1" aria-hidden="true">' + (h.img ? '<img src="' + esc(h.img) + '" alt="" width="88" height="88" loading="lazy">' : '') + '</a><div class="tx"><a class="nm" href="' + esc(h.url) + '"' + (QV ? ' role="button" aria-haspopup="dialog"' : '') + '>' + esc(h.title) + '</a><div class="pz">' + priceHTML(priceOf(h, null)) + '</div></div>' +
        '<button type="button" class="etm-sv' + (inList(h.id) ? ' on' : '') + '" aria-pressed="' + inList(h.id) + '" aria-label="' + (inList(h.id) ? 'شيله من قائمتي' : 'احفظه في قائمتي') + '">' + I.heart + '</button><a class="etm-add view" href="' + esc(h.url) + '" aria-label="اطلبه من المتجر: ' + esc(h.title) + '">' + I.bag + ' اطلبه من المتجر</a>';
      var b = d.querySelector('.etm-add'), sv = d.querySelector('.etm-sv'); newTab(b);
      sv.onclick = function (ev) { ev.stopPropagation(); var on = toggleList(h, slot); sv.classList.toggle('on', on); sv.setAttribute('aria-pressed', on); sv.setAttribute('aria-label', on ? 'شيله من قائمتي' : 'احفظه في قائمتي'); };
      b.onclick = function (ev) { track('select_promotion', { promotion_name: 'etara-magazine', promotion_id: h.id, creative_slot: slot, item_name: h.title, magazine_page: h.page, _h: h }, true); };   // a real link: the browser follows it, so the GA4 linker can carry the visitor over   // the button only opens the product page on the store
      [].forEach.call(d.querySelectorAll('a:not(.etm-add)'), function (a) {
        a.addEventListener('click', function (ev) {
          if (QV && !(ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button)) { ev.preventDefault(); return; }   // plain click: the card handler opens the quick view (which tracks magazine_product_preview)
          track('select_promotion', { promotion_name: 'etara-magazine', promotion_id: h.id, creative_slot: slot, item_name: h.title, magazine_page: h.page, _h: h }, true);
        });
      });
      if (QV) {
        d.addEventListener('click', function (ev) { if (ev.target.closest('.etm-add,.etm-sv') || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button) return; openSheet(h, slot, d.querySelector('.nm')); });
        var nm = d.querySelector('.nm'); nm.addEventListener('keydown', function (ev) { if (ev.key === ' ' || ev.key === 'Spacebar') { ev.preventDefault(); nm.click(); } });   // role=button: Space as well as Enter
      }
      d.addEventListener('mouseenter', function () { hl(h.id, true); }); d.addEventListener('mouseleave', function () { hl(h.id, false); });
      return d;
    }

    var sheet = el('div', 'etm-sheet'); sheet.innerHTML = '<div class="etm-bg"></div><div class="box" role="dialog" aria-modal="true" aria-label="المنتج"><div class="etm-grab"></div><div class="body"></div></div>'; document.body.appendChild(sheet);
    function variantOf(base, i) { var v = base.variants[i], o = {}; for (var k in base) if (k !== '__pr') o[k] = base[k]; o.title = v.title; o.url = v.url; o.img = v.img; o.pid = v.pid; if (v.price != null) { o.price = v.price; o.old = v.old; } o.__base = base; o.__vi = i; if (v.comps) o.comps = v.comps; if (v.comps_title) o.comps_title = v.comps_title; o.vnote = v.note || null; return o; }
    function varName(base, t) {   // drop the words every kind shares so the choices read short
      var all = base.variants.map(function (v) { return v.title.split(' '); }), w = t.split(' '), a = 0, z = 0;
      while (a < w.length - 1 && all.every(function (x) { return x[a] === w[a]; })) a++;
      while (z < w.length - a - 1 && all.every(function (x) { return x[x.length - 1 - z] === w[w.length - 1 - z]; })) z++;
      return w.slice(a, w.length - z).join(' ') || t;
    }
    function openSheet(h, view, opener, quiet) {   // quiet: choosing another kind inside the open quick view is a variant_select, not a new preview
      tipHide(true);
      var wasOpen = sheet.classList.contains('open'), over = wasOpen ? !!sheet.__over : (drw.classList.contains('open') || lst.classList.contains('open') || lb.classList.contains('open'));   // opened from «كل المنتجات» / «قائمتي»: it sits on top of the list, closing returns to the list
      sheet.__h = h.id; sheet.querySelector('.box').setAttribute('aria-label', h.title);
      var body = sheet.querySelector('.body'), cur = priceOf(h);
      var soon = h.kind === 'soon', slot = view === 'stamp' ? 'stamp' : view + '_quickview';
      try { localStorage.setItem('etm_hint', '1'); } catch (x) {}
      body.innerHTML = '<button type="button" class="etm-x qx" aria-label="إغلاق">' + I.x + '</button>' +
        '<div class="qv"><div class="qi">' + (h.img ? '<img src="' + esc(h.img) + '" alt="' + esc(h.title) + '">' : '') + '</div><div class="qd">' +
        '<div class="pz">' + priceHTML(cur, true) + '</div><h4>' + esc(h.title) + '</h4><div class="vat"><span class="cx">' + esc(data.note) + '</span>' + (h.old_note ? '<span class="cx">' + esc(h.old_note) + '</span>' : '') + (soon ? '' : '<span class="cx st">' + PRICE_TXT + '</span>') + (!soon && h.sale_until ? '<span class="cx soon">السعر ده لحد <bdi>' + esc(h.sale_until) + '</bdi></span>' : '') + '</div>' +
        (soon ? '<p class="etm-na"><b>قريبًا</b> ' + SOON_TXT + '</p>' :
        '<div class="acts">' +
        '<a class="etm-add view" href="' + esc(h.url) + '">' + I.bag + ' اطلبه من المتجر</a>' +
        '<button type="button" class="etm-x qh' + (inList(h.id) ? ' on' : '') + '" aria-pressed="' + inList(h.id) + '" aria-label="احفظه في قائمتي">' + I.heart + '<span class="etm-sr">' + (inList(h.id) ? 'محفوظ' : 'احفظه') + '</span></button></div>' +
        '<div class="qfoot"><button type="button" class="etm-qsh">' + I.share + '<span>' + (navigator.share ? 'شارك المنتج' : 'انسخ رابط المنتج') + '</span></button></div>') +
        (h.comps && h.comps.length ? '<div class="etm-comps"><h5>' + (h.comps_title || (h.__base && h.__base.comps_title) || 'محتويات الباقة') + '</h5><ul>' + h.comps.map(function (c) { return '<li>' + (c.img ? '<img src="' + esc(c.img) + '" alt="" width="44" height="44" loading="lazy">' : '') + '<span>' + esc(c.name) + '</span>' + (c.qty ? '<b><span class="etm-sr">الكمية </span><bdi dir="ltr">×' + (+c.qty) + '</bdi></b>' : '') + '</li>'; }).join('') + '</ul></div>' : '') +
        '</div></div>';
      if (!soon) body.querySelector('.etm-qsh').onclick = function () { shareOffer(h); };
      if (view === 'deeplink' && !wasOpen) { var qvEl = body.querySelector('.qv'); qvEl.classList.add('etm-flash'); setTimeout(function () { qvEl.classList.remove('etm-flash'); }, 1600); }
      if (!soon && parseOffer(location.hash)) setHash('#o=' + h.id);   // another product opened from a shared-offer view: the address bar follows
      var base = h.__base || h;
      if (base.variants && base.variants.length > 1) {   // one offer, several kinds (e.g. 4 soap bars): every kind sold online is a choice
        var vl = base.var_label || 'اختار النوع', vw = el('div', 'etm-var', '<h5>' + esc(vl) + '</h5><div class="vr" role="group" aria-label="' + esc(vl) + '"></div>'), vr = vw.querySelector('.vr');
        base.variants.forEach(function (v, i) {
          var on = (h.__vi || 0) === i, c = el('button', 'vc' + (on ? ' on' : ''), (v.img ? '<img src="' + esc(v.img) + '" alt="" width="40" height="40" loading="lazy">' : '') + '<span>' + esc(varName(base, v.title)) + '</span>');
          c.type = 'button'; c.setAttribute('aria-pressed', on);
          c.onclick = function () { if (on) return; var vh = variantOf(base, i); track('magazine_variant_select', { magazine_page: base.page, item_name: v.title, _h: vh }); openSheet(vh, view, undefined, true); };
          vr.appendChild(c);
        });
        var h4 = body.querySelector('.qd h4'); h4.parentNode.insertBefore(vw, h4.nextSibling);
      }
      body.querySelector('.qx').onclick = function () { closeTop(); };
      if (!soon) {
      var b = body.querySelector('.etm-add'); newTab(b);
      b.onclick = function (ev) { track('select_promotion', { promotion_name: 'etara-magazine', promotion_id: h.id, creative_slot: slot, item_name: h.title, magazine_page: h.page, magazine_view: view, _h: h }, true); };   // a real link: the browser follows it, so the GA4 linker can carry the visitor over   // opens the product page on the store
      var qh = body.querySelector('.qh'); qh.onclick = function () { var on = toggleList(h, slot); qh.classList.toggle('on', on); qh.setAttribute('aria-pressed', on); qh.querySelector('span').textContent = on ? 'محفوظ' : 'احفظه'; };
      }
      var sib = liveFirst((byPage[h.page] || []).filter(function (x) { return isOffer(x) && x.id !== h.id; }));
      if (sib.length) {
        var sp = el('div', 'etm-sib', '<h5>من نفس الصفحة</h5><div class="etm-sibrow"></div>'), row = sp.querySelector('.etm-sibrow');
        sib.forEach(function (x) { var t = el('button', 'it', (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy" width="64" height="64">' : '') + '<span>' + esc(x.title) + '</span><b>' + priceHTML(priceOf(x, null), true) + (x.kind === 'soon' ? '<span class="etm-tag">قريبًا</span>' : '') + '</b>'); t.type = 'button'; t.onclick = function () { openSheet(x, 'same_page'); /* openSheet tracks the preview once */ }; row.appendChild(t); });
        var wrapS = el('div', 'etm-sibwrap'); row.parentNode.insertBefore(wrapS, row); wrapS.appendChild(row);
        var bPrev = el('button', 'etm-sibnav prev', I.r), bNext = el('button', 'etm-sibnav next', I.l);
        bPrev.type = bNext.type = 'button'; bPrev.setAttribute('aria-label', 'المنتجات السابقة'); bNext.setAttribute('aria-label', 'المنتجات التالية');
        wrapS.appendChild(bPrev); wrapS.appendChild(bNext);
        var step = function (dir) { row.scrollBy({ left: dir * -Math.max(140, row.clientWidth * 0.8), behavior: RM ? 'auto' : 'smooth' }); };   // RTL: "next" moves left
        bNext.onclick = function () { step(1); }; bPrev.onclick = function () { step(-1); };
        var navState = function () { var max = row.scrollWidth - row.clientWidth, x = Math.abs(row.scrollLeft); wrapS.classList.toggle('scrolls', max > 4); wrapS.classList.toggle('end', x > max - 4); bPrev.disabled = x < 4; bNext.disabled = x > max - 4; };
        row.addEventListener('scroll', navState, { passive: true }); setTimeout(navState, 60); setTimeout(navState, 400); if (window.ResizeObserver) new ResizeObserver(navState).observe(row);
        body.querySelector('.qd').appendChild(sp);
      }
      body.parentNode.scrollTop = 0;
      sheet.classList.add('open'); sheet.classList.toggle('over', over); sheet.__over = over; fnav.classList.remove('show'); opened(opener, over, wasOpen);
      if (!quiet) track('magazine_product_preview', { magazine_page: h.page, item_name: h.title, magazine_view: view, availability: soon ? 'soon' : 'live', _h: h });
    }

    /* ---------- one offer: its own link («#o=<id>»), shared from the quick view ---------- */
    function setHash(h) { try { history.replaceState(history.state, '', location.pathname + location.search + h); } catch (x) {} }
    function parseOffer(h) { var m = /^#o=([\w-]+)$/.exec(h || ''); return m && HBY.hasOwnProperty(m[1]) ? m[1] : ''; }
    function offerURL(id) { return location.origin + location.pathname + '?utm_source=share&utm_medium=offer_share&utm_campaign=' + CAMPAIGN + '&utm_content=' + encodeURIComponent(id) + '#o=' + id; }
    function shareOffer(h) {
      var url = offerURL(h.id);
      track('magazine_offer_share', { magazine_page: h.page, promotion_id: h.id, item_name: h.title, method: navigator.share ? 'native' : 'copy', _h: h });
      if (navigator.share) { navigator.share({ title: h.title + ' - عطارة شوب', url: url }).catch(function () {}); return; }
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('<span>اتنسخ رابط المنتج</span>'); }).catch(function () { window.prompt('انسخ الرابط', url); });
    }

    /* ---------- «قائمتي»: save for later, works without a cart (standalone), share on WhatsApp, add all to cart on the store ---------- */
    var LK = 'etm_list_' + (data.id || 'ed'), LIST = [];
    try { LIST = JSON.parse(localStorage.getItem(LK) || '[]'); } catch (x) { LIST = []; }
    var HBY = {}; allProducts.forEach(function (h) { HBY[h.id] = h; }); LIST = LIST.filter(function (id) { return HBY[id]; });
    function inList(id) { return LIST.indexOf(id) > -1; }
    function syncHearts(id) { var on = inList(id); [].forEach.call(document.querySelectorAll('.etm-it[data-h="' + id + '"] .etm-sv'), function (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'شيله من قائمتي' : 'احفظه في قائمتي'); }); var q = sheet.querySelector('.qh'); if (q && sheet.__h === id) { q.classList.toggle('on', on); q.setAttribute('aria-pressed', on); var sp = q.querySelector('span'); if (sp) sp.textContent = on ? 'محفوظ' : 'احفظه'; } }
    function saveList() { try { localStorage.setItem(LK, JSON.stringify(LIST)); } catch (x) {} badge(); }
    function badge(bump) { [].forEach.call(document.querySelectorAll('.etm-badge'), function (b) { b.textContent = LIST.length; b.hidden = !LIST.length; if (bump) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } }); }
    function toggleList(h, slot) {
      var on = !inList(h.id);
      if (on) LIST.push(h.id); else LIST.splice(LIST.indexOf(h.id), 1);
      saveList(); badge(on); syncHearts(h.id);
      track(on ? 'magazine_list_add' : 'magazine_list_remove', { item_name: h.title, promotion_id: h.id, magazine_page: h.page, creative_slot: slot, _h: h });
      if (on && !lst.classList.contains('open')) { var t = toast('<span style="white-space:nowrap;display:inline-flex;gap:6px;align-items:center">' + I.check + ' اتحفظ في قائمتي</span><button type="button">شوف القائمة</button>'); t.querySelector('button').onclick = function () { t.remove(); closeAll(); setTimeout(openList, 60); }; }
      if (lst.classList.contains('open')) paintList();
      return on;
    }
    var lst = el('div', 'etm-drw etm-lstd'); lst.innerHTML = '<div class="etm-bg"></div><div class="box" role="dialog" aria-modal="true" aria-label="قائمتي"><div class="hd"><b>قائمتي</b><button type="button" class="etm-x" aria-label="إغلاق">' + I.x + '</button></div><div class="bd"></div><div class="ft"></div></div>';
    document.body.appendChild(lst);
    function paintList() {
      var bd = lst.querySelector('.bd'), ft = lst.querySelector('.ft'); bd.innerHTML = ''; ft.innerHTML = '';
      if (!LIST.length) { bd.innerHTML = '<div class="etm-empty">' + lu(LU.heart, 40, 1.5) + '<b>قائمتك فاضية</b><span>اضغط ♡ على أي منتج تلاقيه هنا</span></div>'; return; }
      var tot = 0, sav = 0, wrap = el('div', 'etm-items');
      LIST.forEach(function (id) {
        var h = HBY[id], d = item(h, 'list'), pr = priceOf(h, null); if (pr.now) tot += pr.now; if (pr.old && pr.now && pr.old > pr.now) sav += pr.old - pr.now;
        var rm = el('button', 'etm-rm', lu(LU.x, 16, 2.2)); rm.type = 'button'; rm.setAttribute('aria-label', 'شيله من القائمة'); rm.onclick = function () { toggleList(h, 'list'); };
        wrap.appendChild(d);
      });
      bd.appendChild(wrap);
      ft.innerHTML = (sav > 0 ? '<div class="sv">توفيرك ' + money(sav) + ' عن السعر قبل الخصم</div>' : '') + '<div class="tt"><span>المجموع التقريبي (' + (LIST.length === 1 ? 'منتج واحد' : LIST.length === 2 ? 'منتجين' : '<bdi>' + LIST.length + '</bdi> ' + (LIST.length <= 10 ? 'منتجات' : 'منتج')) + ')</span><b class="etm-now">' + money(tot) + '</b></div>' +
                '<button type="button" class="etm-wa">' + '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.1-1.3A9.9 9.9 0 1 0 12.04 2zm5.8 14.1c-.25.7-1.45 1.33-2 1.37-.53.05-1.02.25-3.45-.72-2.9-1.15-4.76-4.13-4.9-4.32-.14-.2-1.17-1.56-1.17-2.98s.74-2.1 1-2.4c.27-.3.58-.37.78-.37h.56c.18 0 .42-.07.66.5.25.6.84 2.05.91 2.2.08.15.12.33.03.52-.1.2-.15.32-.3.5-.14.17-.3.38-.43.5-.14.15-.29.3-.12.6.17.29.75 1.24 1.6 2 1.1.98 2.04 1.29 2.33 1.43.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.2-.3.39-.25.65-.15.27.1 1.7.8 1.99.95.29.15.48.22.56.34.07.12.07.7-.18 1.4z"/></svg>' + ' شارك قائمتك على واتساب</button>';
      ft.querySelector('.etm-wa').onclick = function () {
        var lines = LIST.map(function (id, i) { var h = HBY[id], pr = priceOf(h, null); return (i + 1) + '. ' + h.title + (pr.now ? ' — ' + egp(pr.now) + ' جنيه' : '') + (h.sale_until ? ' (السعر لحد ' + h.sale_until + ')' : '') + '\n' + shareUrl(h.url, h.id); });
        var tot2 = LIST.reduce(function (a, id) { var pr = priceOf(HBY[id], null); return a + (pr.now || 0); }, 0); var msg = 'قائمتي من مجلة «عروض بداية السنة» - عطارة شوب 🛍️\n\n' + lines.join('\n\n') + '\n\nالمجموع التقريبي: ' + egp(tot2) + ' جنيه' + '\nالأسعار دي أسعار المتجر الحالية وممكن تتغيّر.';
        track('magazine_list_share', { magazine_list_size: LIST.length, currency: 'EGP', value: tot2, items: LIST.map(function (id) { return ident(HBY[id]).items[0]; }) });
        window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
      };
    }
    function openList(ev) { paintList(); lst.classList.add('open'); fnav.classList.remove('show'); opened(ev && ev.currentTarget); track('magazine_list_open', { magazine_list_size: LIST.length }); }
    lst.querySelector('.hd .etm-x').onclick = function () { closeAll(); }; lst.querySelector('.etm-bg').onclick = function () { closeAll(); };

    var drw = el('div', 'etm-drw'); drw.innerHTML = '<div class="etm-bg"></div><div class="box" role="dialog" aria-modal="true" aria-label="كل المنتجات"><div class="hd"><b>كل منتجات المجلة (' + allOffers.length + ')</b><button type="button" class="etm-x" aria-label="إغلاق">' + I.x + '</button></div>' +
      '<label class="sr">' + I.search + '<input type="search" placeholder="ابحث عن منتج في المجلة"></label><div class="etm-flt" role="group" aria-label="تصفية وترتيب"></div><div class="bd"></div></div>';
    document.body.appendChild(drw);
    var drwBuilt = false;
    function openDrawer(ev) {
      if (!drwBuilt) {
        drwBuilt = true; var bd = drw.querySelector('.bd');
        for (var p = 1; p <= N; p++) {
          var items = liveFirst((byPage[p] || []).filter(function (h) { return isOffer(h) && !h.isDup; })); if (!items.length) continue;
          var sec = el('section'); sec.innerHTML = '<h5><span>صفحة ' + p + '</span><button type="button">افتح الصفحة</button></h5>';
          (function (pp) { sec.querySelector('h5 button').onclick = function () { closeAll(); setTimeout(function () { mark(pp); go(pp); }, 140); }; })(p);
          var wrap = el('div', 'etm-items'); items.forEach(function (h) { wrap.appendChild(item(h, 'drawer')); }); sec.appendChild(wrap); bd.appendChild(sec);
        }
        var nrm = function (t) { return String(t || '').replace(/[\u0660-\u0669]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[\u06F0-\u06F9]/g, function (d) { return d.charCodeAt(0) - 0x6F0; }).toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ی/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ').split(' ').map(function (w) { return w.length > 3 ? w.replace(/^(وال|بال|فال|كال|لل|ال)/, '') : w; }).join(' '); };
        var SYN = { 'كريمات': ['كريم'], 'زيوت': ['زيت'], 'شامبوهات': ['شامبو'], 'سيرم': ['سيروم', 'سيرم'], 'سيروم': ['سيروم', 'سيرم'], 'اوردينري': ['اورديناري', 'اوردينري'], 'اورديناري': ['اورديناري', 'اوردينري'],
          'جنسنج': ['جينسنج', 'جنسنج'], 'جينسينج': ['جينسنج', 'جينسينج'], 'جنسنغ': ['جينسنج'], 'جينسنغ': ['جينسنج'], 'جنسينغ': ['جينسنج'], 'جنسينج': ['جينسنج'], 'جينسينغ': ['جينسنج'], 'جينسنق': ['جينسنج'], 'جنسنق': ['جينسنج'], 'جينسينق': ['جينسنج'], 'جنسينق': ['جينسنج'],
          'دايزي': ['دازي'], 'ديزي': ['دازي'], 'تريسيمي': ['تريسمي'], 'يوسيرين': ['يوسرين'], 'اوسيرين': ['يوسرين'], 'سيتافل': ['سيتافيل'], 'ساكيورا': ['ساكورا'], 'تمرتي': ['تمريتي'], 'شوكولاته': ['شوكولاته', 'شيكولاته'], 'شيكولاته': ['شوكولاته', 'شيكولاته'],
          'ماتشا': ['ماتشا', 'matcha'], 'اجهزه': ['جهاز'] };   // common spellings; the offers' own search words (`kw`) carry the brand spellings
        var STOP = { 'ماركه': 1, 'ماركة': 1, 'منتج': 1, 'منتجات': 1, 'عرض': 1, 'عروض': 1, 'من': 1 };
        var input = drw.querySelector('input'), flt = drw.querySelector('.etm-flt');
        input.setAttribute('aria-label', 'ابحث في منتجات المجلة');
        var flat = el('div', 'etm-items'); flat.style.display = 'none'; bd.appendChild(flat);   // sorted view: one list, no page headings
        var none = el('div', 'etm-empty'); none.style.display = 'none'; bd.appendChild(none);
        // the rows in page order, each with the wrapper it belongs to
        var rows = [].map.call(bd.querySelectorAll('.etm-it'), function (it, i) { return { el: it, home: it.parentNode, h: ALL[it.getAttribute('data-h')], i: i }; });
        var F = { available: false, bundles: false, sort: '', page: 0 };
        function avail(h) { return h.kind !== 'soon' && (h.__any != null ? h.__any : !priceOf(h, null).oos); }
        function offOf(h) { var q = priceOf(h, null); return q.old && q.now && q.old > q.now ? 1 - q.now / q.old : 0; }
        var SORTIC = lu('<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>', 15, 2);
        var SECF = Object.keys(SEC).map(Number).filter(function (q) { return allOffers.some(function (h) { return h.page === q && q > 1; }); }).sort(function (a, b) { return a - b; });
        [['all', 'الكل'], ['cheapest', 'الأرخص']].concat(allOffers.filter(offOf).length >= 3 ? [['biggest_discount', 'أكبر خصم']] : [], allOffers.some(function (h) { return h.bundle; }) ? [['bundles', 'الباقات']] : [], SECF.map(function (q) { return ['p' + q, SECS[q] || SEC[q]]; })).forEach(function (c) {
          var sort = c[0] === 'biggest_discount' || c[0] === 'cheapest', b = el('button', null, (sort ? SORTIC : '') + '<span>' + c[1] + '</span>' + (sort ? '' : ' <em></em>'));
          b.type = 'button'; b.setAttribute('data-f', c[0]); if (sort) b.setAttribute('aria-label', 'رتّب: ' + c[1]);
          b.onclick = function () { chip(c[0]); }; flt.appendChild(b);
        });
        function near(a, b) {   // one letter wrong, missing, extra or swapped
          if (Math.abs(a.length - b.length) > 1 || b.length < 4) return false; var i = 0; while (i < a.length && a[i] === b[i]) i++;
          return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
        }
        function apply() {   // search + filters + sort over the rows already built; returns the number shown
          if (input.value.trim() && F.page && !F.held) { F.page = 0; }   // typing searches every section
          var raw = input.value.trim(), words = nrm(raw).split(' ').filter(function (w) { return w && !STOP[w]; }), hits = 0, n = { all: 0, available: 0, bundles: 0 }, fuzzy = false;
          SECF.forEach(function (q) { n['p' + q] = 0; });
          var hay = rows.map(function (r) { return nrm(r.el.textContent + ' ' + ((r.h && SEC[r.h.page]) || '') + ' ' + ((r.h && r.h.kw) || '')); });
          function has(t, r, w) { if (w === 'خصم' || w === 'خصومات' || w === 'تخفيض') return offOf(r.h) > 0; return (SYN[w] || [w]).some(function (x) { return t.indexOf(x) > -1; }) || (fuzzy && w.length > 4 && t.split(' ').some(function (x) { return near(w, x); })); }
          if (words.length && !rows.some(function (r, i) { return words.every(function (w) { return has(hay[i], r, w); }); })) fuzzy = true;   // nothing matches as typed: allow one wrong letter
          rows.forEach(function (r, i) {
            var found = !words.length || words.every(function (w) { return has(hay[i], r, w); });
            var av = avail(r.h), bu = !!r.h.bundle, ok = found && (!F.available || av) && (!F.bundles || bu) && (!F.page || r.h.page === F.page);
            if (found && n['p' + r.h.page] != null) n['p' + r.h.page]++;
            if (found) { n.all++; if (av && (!F.bundles || bu)) n.available++; if (bu && (!F.available || av)) n.bundles++; }
            r.el.style.display = ok ? '' : 'none'; if (ok) hits++;
          });
          var order = rows.slice(); if (F.sort) order.sort(function (a, b) { return (a.h.kind === 'soon') - (b.h.kind === 'soon') || (F.sort === 'cheapest' ? priceOf(a.h, null).now - priceOf(b.h, null).now : offOf(b.h) - offOf(a.h)) || a.i - b.i; });
          order.forEach(function (r) { var to = F.sort ? flat : r.home; if (F.sort || r.el.parentNode !== to) to.appendChild(r.el); });
          flat.style.display = F.sort && hits ? '' : 'none';
          [].forEach.call(bd.querySelectorAll('section'), function (sc) { sc.style.display = !F.sort && [].some.call(sc.querySelectorAll('.etm-it'), function (i) { return i.style.display !== 'none'; }) ? '' : 'none'; });
          var filtered = F.available || F.bundles || !!F.page;
          none.style.display = (words.length || filtered) && !hits ? '' : 'none';
          none.innerHTML = words.length ? '<b>ملقيناش «' + esc(raw) + '»</b><span>' + (filtered ? 'اختار «الكل» أو جرّب كلمة أقصر' : 'جرّب اسم الماركة أو كلمة أقصر، أو اتصفّح قسم:') + '</span>' : '<b>مفيش منتجات بالتصفية دي</b><span>اختار «الكل» تشوف كل المنتجات</span>';
          if (words.length && !hits && !filtered) { var sx = el('div', 'etm-secx'); Object.keys(SEC).map(Number).filter(function (q) { return q > 1 && q < N && (byPage[q] || []).some(isOffer); }).sort(function (a, b) { return a - b; }).forEach(function (q) { var sb = el('button', null, esc(SEC[q])); sb.type = 'button'; sb.onclick = function () { track('magazine_toc_click', { magazine_page: 0, target_page: q, creative_slot: 'search_empty' }); closeAll(); setTimeout(function () { mark(q); go(q); }, 140); }; sx.appendChild(sb); }); none.appendChild(sx); }
          drw.querySelector('.hd b').textContent = words.length ? 'نتائج البحث (' + hits + ')' : filtered ? 'المعروض (' + hits + ' من ' + allOffers.length + ')' : 'كل منتجات المجلة (' + allOffers.length + ')';
          [].forEach.call(flt.children, function (b) {
            var k = b.getAttribute('data-f'), em = b.querySelector('em'); if (em) em.innerHTML = '<bdi>' + n[k] + '</bdi>';
            b.setAttribute('aria-pressed', k === 'all' ? !filtered : k === 'available' || k === 'bundles' ? F[k] : /^p\d/.test(k) ? F.page === +k.slice(1) : F.sort === k);
          });
          return hits;
        }
        function chip(k) {
          var on = true;
          if (k === 'all') { F.available = F.bundles = false; F.page = 0; }
          else if (/^p\d/.test(k)) { on = F.page !== +k.slice(1); F.page = on ? +k.slice(1) : 0; }
          else if (k === 'available' || k === 'bundles') on = F[k] = !F[k];
          else { on = F.sort !== k; F.sort = on ? k : ''; }
          var hits = apply(); bd.scrollTop = 0;
          track('magazine_list_filter', { filter: k, filter_on: on, results_count: hits });
        }
        apply();
        var sT = null, sSeen = {};   // «magazine_search»: once per distinct term, 800 ms after the last keystroke, 2+ characters
        input.addEventListener('input', function () {
          var nHits = apply(), term = this.value.trim().replace(/\s+/g, ' '); clearTimeout(sT);
          if (term.length >= 2) sT = setTimeout(function () { var key = term.toLowerCase(); if (sSeen[key]) return; sSeen[key] = 1; track('magazine_search', { search_term: term, results_count: nHits }); }, 800);
        });
      }
      drw.classList.add('open'); drw.querySelector('.bd').scrollTop = drw.__y || 0; fnav.classList.remove('show'); opened(ev && ev.currentTarget); track('magazine_all_products', {});
    }

    var lb = el('div', 'etm-lb'); lb.innerHTML = '<div class="etm-bg" style="background:rgba(0,0,0,.88)"></div><div class="box" role="dialog" aria-modal="true" aria-label="تكبير الصفحة"><div class="hd"><b class="t"></b><div class="grp"><button type="button" data-z="-" aria-label="تصغير">−</button><button type="button" data-z="+" aria-label="تكبير">+</button><button type="button" data-z="x" aria-label="إغلاق">' + I.x + '</button></div></div><div class="sc"><div class="pg"></div></div></div>';
    document.body.appendChild(lb);
    var lbZ = 1, lbAtT = 0;
    function lbSize() { var sc = lb.querySelector('.sc'), base = Math.min(sc.clientWidth, (sc.clientHeight - 10) / R); lb.querySelector('.pg').style.width = Math.round(base * lbZ) + 'px'; }
    function fitZ() { var sc = lb.querySelector('.sc'); return Math.max(1, sc.clientWidth / Math.min(sc.clientWidth, (sc.clientHeight - 10) / R)); }   // the zoom factor that fills the width
    function lbKeep() { var a = lb.querySelector('.pg').getBoundingClientRect(), b = lb.querySelector('.sc').getBoundingClientRect(), f = { x: (b.left + b.width / 2 - a.left) / a.width, y: (b.top + b.height / 2 - a.top) / a.height }; lbSize(); lbAt(f); }   // + and - keep the point being read in the middle
    function lbAt(f) { var sc = lb.querySelector('.sc'), a = lb.querySelector('.pg').getBoundingClientRect(), b = sc.getBoundingClientRect(); sc.scrollLeft += a.left + f.x * a.width - (b.left + b.width / 2); sc.scrollTop += a.top + f.y * a.height - (b.top + b.height / 2); }   // bring a point of the page to the middle
    lb.querySelector('.sc').addEventListener('dblclick', function (e) { if (Date.now() - lbAtT < 600) return; /* the double tap that opened the zoom */ var a = lb.querySelector('.pg').getBoundingClientRect(), f = { x: (e.clientX - a.left) / a.width, y: (e.clientY - a.top) / a.height }, z = fitZ(); lbZ = lbZ > z * 1.3 ? z : z * 2; lbSize(); lbAt(f); });
    function openZoom(n, at) {
      lbAtT = Date.now(); lbZ = touch ? 2 : 1.25; var pg = lb.querySelector('.pg'); pg.innerHTML = ''; pg.appendChild(pageNode(n, 'zoom', 1996));
      lb.querySelector('.t').textContent = 'صفحة ' + n + ' من ' + N; lb.classList.add('open'); fnav.classList.remove('show'); opened(); var sc = lb.querySelector('.sc'); if (touch) lbZ = 2 * fitZ(); lbSize(); lbAt(at || { x: 0.5, y: 0 });
      track('magazine_zoom', { magazine_page: n });
    }
    lb.querySelector('[data-z="+"]').onclick = function () { lbZ = Math.min(3 * fitZ(), lbZ + 0.5 * fitZ()); lbKeep(); };
    lb.querySelector('[data-z="-"]').onclick = function () { lbZ = Math.max(1, lbZ - 0.5 * fitZ()); lbKeep(); };
    function anyOpen() { return sheet.classList.contains('open') || drw.classList.contains('open') || lb.classList.contains('open') || lst.classList.contains('open'); }
    var NOFLIP = false, LISTIN = false, STARTVIS = false, BASEFOCUS = null, OVERFOCUS = null, LAYERS = 0, HIST = 0, SKIPPOP = 0;
    function isOpen(x) { return x.classList.contains('open'); }
    function setInert(on) {   // everything outside the TOP overlay is inert (a quick view on top of the list makes the list inert too)
      var top = [sheet, drw, lb, lst].filter(isOpen)[0];
      [].forEach.call(document.body.children, function (e) {
        var skip = e === top || e === LIVE_RGN || e.tagName === 'SCRIPT' || e.tagName === 'STYLE';
        if (on && !skip) { if (!e.hasAttribute('inert')) { e.setAttribute('inert', ''); e.__etmInert = 1; } }
        else if (e.__etmInert) { e.removeAttribute('inert'); e.__etmInert = 0; }
      });
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Tab' || !anyOpen()) return;
      var o = [sheet, drw, lb, lst].filter(isOpen)[0], bx = o && o.querySelector('.box'); if (!bx) return;
      var f = [].filter.call(bx.querySelectorAll('a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])'), function (x) { return x.offsetParent !== null; }); if (!f.length) return;
      var a = f[0], z = f[f.length - 1];
      if (ev.shiftKey && (document.activeElement === a || document.activeElement === bx)) { ev.preventDefault(); z.focus(); }
      else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); }
    });
    function focusTopBox() { setTimeout(function () { var o = [sheet, drw, lb, lst].filter(isOpen)[0], bx = o && o.querySelector('.box'); if (bx) { bx.setAttribute('tabindex', '-1'); bx.focus({ preventScroll: true }); } }, 30); }
    // opener: the element that opened the overlay (focus returns to it). Moving inside an open quick view (same-page card, another kind) never replaces it;
    // a quick view opened over «كل المنتجات» / «قائمتي» is a second layer with its own opener (the row), the first layer keeps the toolbar button.
    function opened(opener, over, reopen) {
      untoast();
      if (!reopen) { if (over) OVERFOCUS = opener || document.activeElement; else if (!LAYERS) BASEFOCUS = opener || document.activeElement; }
      LAYERS = Math.max(LAYERS, over ? 2 : 1); document.documentElement.style.overflow = 'hidden'; setInert(true); focusTopBox();
      try { while (HIST < LAYERS) { history.pushState({ etm: HIST + 1 }, ''); HIST++; } } catch (x) {}
    }
    function restoreFocus(el, fallback) { try { if (el && el.focus && document.documentElement.contains(el)) el.focus({ preventScroll: true }); else if (fallback) fallback.focus({ preventScroll: true }); } catch (x) {} }
    function closeSheetOnly(fromPop) {   // the quick view on top of a list closes; the list stays (scroll position and search kept)
      if (!RM) { sheet.classList.add('closing'); setTimeout(function () { sheet.classList.remove('closing'); sheet.classList.remove('over'); }, 200); } else sheet.classList.remove('over');
      sheet.classList.remove('open'); sheet.__over = false; untoast(); LAYERS = 1; setInert(true);
      var under = [drw, lst, lb].filter(isOpen)[0]; restoreFocus(OVERFOCUS, under && under.querySelector('.box')); OVERFOCUS = null;
      if (!fromPop && HIST > 1) { HIST--; SKIPPOP++; try { history.back(); } catch (x) { SKIPPOP--; } }
    }
    function closeTop() { if (sheet.classList.contains('open') && sheet.__over) closeSheetOnly(); else closeAll(); }
    function closeAll(fromPop) {
      var was = anyOpen(); if (isOpen(drw)) drw.__y = drw.querySelector('.bd').scrollTop; [sheet, drw, lst].forEach(function (o) { if (o.classList.contains('open') && !RM) { o.classList.add('closing'); setTimeout(function () { o.classList.remove('closing'); }, 200); } });
      sheet.classList.remove('open'); sheet.__over = false; drw.classList.remove('open'); lb.classList.remove('open'); lst.classList.remove('open'); untoast(); [].forEach.call(document.querySelectorAll('.etm-hs.hl,.etm-it.hl'), function (e) { e.classList.remove('hl'); });
      if (was) { document.documentElement.style.overflow = ''; setInert(false); if (!wide()) fnavShow(); restoreFocus(BASEFOCUS); }
      LAYERS = 0; BASEFOCUS = OVERFOCUS = null;
      if (HIST) { var n = HIST; HIST = 0; SKIPPOP++; try { history.go(-n); } catch (x) { SKIPPOP--; } }
    }
    window.addEventListener('popstate', function () {
      if (SKIPPOP) { SKIPPOP--; return; }
      if (HIST) HIST--;
      if (!anyOpen()) { LEFT = false; TURNHOW = 'back'; var bq = parseHash(location.hash) || 1; if (bq !== readingPage()) go(bq, true); return; }   // r3: Back after a section jump
      if (HIST >= 1 && sheet.classList.contains('open') && sheet.__over) closeSheetOnly(true); else closeAll(true);
    });
    [sheet, drw, lb].forEach(function (o) { o.querySelector('.etm-bg').addEventListener('click', function () { if (o === sheet) closeTop(); else closeAll(); }); });
    drw.querySelector('.etm-x').onclick = function () { closeAll(); }; lb.querySelector('[data-z="x"]').onclick = function () { closeAll(); };

    /* ---------- price stamps: live price laid over each printed roundel (print is ~9 px on a phone) ---------- */
    var PWO = window.ResizeObserver ? new ResizeObserver(function (es) { es.forEach(function (e) { e.target.style.setProperty('--pw', e.target.clientWidth + 'px'); fitHits(e.target); }); }) : null;
    // every hotspot gets a tap area of at least 44x44 CSS px: the box is grown symmetrically (kept inside the page) through the --hx-* extents of its :after;
    // where two grown areas would overlap, the overlap is split down the middle, and a hotspot never takes over another one's visible box
    var MINHIT = 44;
    function fitHits(d) {
      var W = d.clientWidth, H = d.clientHeight; if (!W || !H) return;
      function grow(lo, hi, max) { var need = Math.max(0, MINHIT - (hi - lo)) / 2, a = lo - need, b = hi + need; if (a < 0) { b = Math.min(max, b - a); a = 0; } if (b > max) { a = Math.max(0, a - (b - max)); b = max; } return [a, b]; }
      var as = [].slice.call(d.querySelectorAll('.etm-hs')), R = as.map(function (a) {
        var l = a.offsetLeft, t = a.offsetTop, r = l + a.offsetWidth, b = t + a.offsetHeight, gx = grow(l, r, W), gy = grow(t, b, H);
        return { l: l, t: t, r: r, b: b, L: gx[0], R: gx[1], T: gy[0], B: gy[1] };
      });
      for (var pass = 0; pass < 2; pass++) for (var i = 0; i < R.length; i++) for (var j = i + 1; j < R.length; j++) {
        var a = R[i], b = R[j], ox = Math.min(a.R, b.R) - Math.max(a.L, b.L), oy = Math.min(a.B, b.B) - Math.max(a.T, b.T);
        if (ox <= 0 || oy <= 0) continue;
        var u, v, mid;
        if (oy <= ox) { u = a.t + a.b <= b.t + b.b ? a : b; v = u === a ? b : a; mid = (v.T + u.B) / 2; u.B = Math.min(Math.max(mid, u.b), Math.max(v.t, u.b)); v.T = Math.max(Math.min(mid, v.t), Math.min(u.b, v.t)); }
        else { u = a.l + a.r <= b.l + b.r ? a : b; v = u === a ? b : a; mid = (v.L + u.R) / 2; u.R = Math.min(Math.max(mid, u.r), Math.max(v.l, u.r)); v.L = Math.max(Math.min(mid, v.l), Math.min(u.r, v.l)); }
      }
      R.forEach(function (q, k) {   // a hotspot that lost room on one side to a neighbour takes it back on its free side (e.g. the first and last of six stacked rows), never into another hotspot
        var need = MINHIT - (q.B - q.T), cy = q.t + q.b, cx = q.l + q.r;
        if (need > 0.5) {
          var up = 0, dn = H; R.forEach(function (o, m) { if (m === k || o.R <= q.L + 1.5 || o.L >= q.R - 1.5) return; if (o.t + o.b < cy) up = Math.max(up, Math.min(o.B, q.t)); else dn = Math.min(dn, Math.max(o.T, q.b)); });
          var t = Math.max(up, q.T - need); need -= q.T - t; q.T = t; q.B = Math.min(dn, q.B + Math.max(0, need));
        }
        need = MINHIT - (q.R - q.L);
        if (need > 0.5) {
          var lf = 0, rt = W; R.forEach(function (o, m) { if (m === k || o.B <= q.T + 1.5 || o.T >= q.B - 1.5) return; if (o.l + o.r < cx) lf = Math.max(lf, Math.min(o.R, q.l)); else rt = Math.min(rt, Math.max(o.L, q.r)); });
          var l = Math.max(lf, q.L - need); need -= q.L - l; q.L = l; q.R = Math.min(rt, q.R + Math.max(0, need));
        }
      });
      as.forEach(function (a, k) { var q = R[k], st = a.style; st.setProperty('--hx-l', Math.max(0, q.l - q.L).toFixed(1) + 'px'); st.setProperty('--hx-r', Math.max(0, q.R - q.r).toFixed(1) + 'px'); st.setProperty('--hx-t', Math.max(0, q.t - q.T).toFixed(1) + 'px'); st.setProperty('--hx-b', Math.max(0, q.B - q.b).toFixed(1) + 'px'); });
    }
    // WCAG contrast: white ink if it reaches 4.5:1 on the printed fill, else dark ink; if neither does (hot pink), the fill is darkened a touch until white does
    function lumOf(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
    function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    function crOf(a, b) { return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
    function hex3(x) { var m = /^#?([0-9a-f]{6})$/i.exec(String(x || '')); return m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4), 16)] : [47, 107, 18]; }
    function stampInk(bgHex) {
      var c = hex3(bgHex), Lb = lumOf(c), dark = [28, 36, 22], Ld = lumOf(dark);
      if (crOf(1, Lb) >= 4.5) return { bg: c, fg: [255, 255, 255], dark: false };
      if (crOf(Ld, Lb) >= 4.5) return { bg: c, fg: dark, dark: true };
      for (var k = 0.97; k > 0.4; k -= 0.02) { var d = [c[0] * k, c[1] * k, c[2] * k].map(Math.round); if (crOf(1, lumOf(d)) >= 4.5) return { bg: d, fg: [255, 255, 255], dark: false }; }
      return { bg: c, fg: [255, 255, 255], dark: false };
    }
    function rgbs(c) { return 'rgb(' + c.join(',') + ')'; }
    function paintStamp(b, h, pr) {
      if (pr.now == null || isNaN(pr.now)) return;
      b.classList.toggle('long', egp(pr.now).length >= 5); b.classList.toggle('xl', egp(pr.now).length >= 8);
      var off = pr.old && pr.old > pr.now ? Math.round((1 - pr.now / pr.old) * 100) : 0;
      b.style.setProperty('--k', Math.min(1, 2.1 / (egp(pr.now).length * 0.5 + 0.84)).toFixed(3));   // long prices (1,499) shrink so they stay inside the circle
      b.innerHTML = (off ? '<del aria-hidden="true"><bdi>' + egp(pr.old) + '</bdi></del>' : '') + '<span class="n" aria-hidden="true"><bdi>' + egp(pr.now).replace(/\.(\d+)$/, '<small class="c">.$1</small>') + '</bdi></span><span class="cu" aria-hidden="true">جنيه</span>' + (pr.oos ? '<span class="b" aria-hidden="true">خلص</span>' : '') + '<i class="pl" aria-hidden="true">+</i>';   // r3: the small «+», not a pulsing ring
      b.setAttribute('aria-label', h.title + '، السعر ' + egp(pr.now) + ' جنيه' + (off ? ' بدل ' + egp(pr.old) + '، وفّر ' + off + '%' : '') + (pr.oos ? '، مش متوفر دلوقتي' : ''));
    }
    function addStamp(d, h, view) {
      var c = h.price_circle, b = el('button', 'etm-stamp'); b.type = 'button'; b.setAttribute('data-stamp', h.id); b.setAttribute('aria-haspopup', 'dialog');
      var ink = stampInk(h.price_bg || '#2F6B12'); if (ink.dark) b.classList.add('dk');
      b.style.cssText = 'left:' + c[0] + '%;top:' + c[1] + '%;--d:' + (c[2] * 1.015 / 100).toFixed(4) + ';background:' + rgbs(ink.bg) + ';color:' + rgbs(ink.fg);
      paintStamp(b, h, priceOf(h, null));
      var hs = d.querySelector('.etm-hs[data-h="' + h.id + '"]');
      if (hs) { b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); b.addEventListener('mousedown', function (ev) { ev.preventDefault(); }); }   // the product's one tab stop is its hotspot
      b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); openSheet(h, 'stamp', hs || b); });
      if (!touch) { b.addEventListener('mouseenter', function () { tipShow(h, b); }); b.addEventListener('mouseleave', tipHide); }
      d.appendChild(b);
    }

    function goal(h, n, slot) { closeAll(); try { if (!HIST && h.target !== readingPage()) { syncHash(readingPage(), true); history.pushState({ etmJump: 1 }, '', location.pathname + location.search + '#p=' + h.target); } } catch (x) {}   /* r3: Back returns to the page the jump started from */ var here = !!flip && wide() && spread(flip.getCurrentPageIndex()).indexOf(h.target) > -1; go(h.target); if (here) spot(h.target); track('magazine_toc_click', { magazine_page: n, target_page: h.target, creative_slot: slot }); }   // cover: a contents line (printed hotspot or chip) jumps to its section
    var spotT = null;
    function spot(p) {   // desktop: the goal's page is already open, so nothing would move: outline that page and light up its cards in the side panel
      var side = desk.querySelector('.etm-side'), art = bookEl.querySelector('.etm-page[data-page="' + p + '"]');
      var cards = [].filter.call(side.querySelectorAll('.etm-it'), function (c) { var h = ALL[c.getAttribute('data-h')]; return h && (byPage[p] || []).some(function (x) { return x.id === h.id; }); });
      var off = function () { [].forEach.call(desk.querySelectorAll('.etm-here'), function (e) { e.classList.remove('etm-here'); }); };
      clearTimeout(spotT); off(); void bookEl.offsetWidth;   // a second click restarts the animation
      [art].concat(cards).forEach(function (e) { if (e) e.classList.add('etm-here'); });
      side.scrollTop = 0; side.querySelector('.etm-items').scrollLeft = 0;
      spotT = setTimeout(off, 1600);
    }
    function pageNode(n, view, w) {
      var d = el('div', 'etm-page'); d.setAttribute('data-page', n);
      var im = el('img'); im.src = sized(srcs[n - 1], w); im.alt = 'صفحة ' + n + ' من مجلة عروض بداية السنة';
      // R4: the hidden twin (the phone list on desktop, never shown) stays lazy; the flip book loads the cover now and its neighbours when show() asks for them
      im.loading = view === 'zoom' ? 'eager' : view === 'flip' ? (n === 1 ? 'eager' : 'lazy') : (n <= 2 && !wide()) ? 'eager' : 'lazy';
      if (n === 1 && (view === 'flip' || (view === 'list' && !wide()))) try { im.fetchPriority = 'high'; } catch (x) {} im.decoding = 'async'; im.draggable = false;
      if (view !== 'zoom' && PAGE_RE.test(srcs[n - 1])) {   // srcset sized to the displayed width (same list as the <link rel=preload> in index.html, so the preloaded cover is the one used)
        im.srcset = SRCW.map(function (x) { return sized(srcs[n - 1], x) + ' ' + x + 'w'; }).join(', ');
        im.sizes = view === 'flip' ? (pw || 504) + 'px' : '(max-width: 599px) 100vw, 560px';   // r7: phones show the page edge to edge
      }
      im.width = w; im.height = Math.round(w * R); d.appendChild(im);
      im.addEventListener('error', function () {   // offline or a dropped connection: say so and let the reader retry
        if (d.querySelector('.etm-noimg')) return; var m = el('div', 'etm-noimg', '<b>الصفحة محمّلتش</b><span>اتأكد من النت وجرّب تاني</span><button type="button">جرّب تاني</button>'); im.style.visibility = 'hidden'; d.appendChild(m);
        function again() { m.remove(); im.style.visibility = ''; var a = im.srcset, b = im.src; im.removeAttribute('srcset'); im.src = ''; if (a) im.srcset = a; im.src = b; window.removeEventListener('online', again); }
        m.querySelector('button').onclick = function (ev) { ev.stopPropagation(); again(); }; window.addEventListener('online', again);
      });
      if (view !== 'zoom') {   // text alternative of the printed page: headline and offers
        var offers = (byPage[n] || []).filter(isOffer);
        d.appendChild(el('div', 'etm-sr etm-alt', '<h2>' + esc((data.heads || [])[n - 1] || '') + '</h2>' + (offers.length ? '<ul>' + offers.map(function (h) { return '<li>' + esc(said(h)) + '</li>'; }).join('') + '</ul>' : '')));
      }
      if (view !== 'zoom') {   // tap/click the page itself (not a product) to zoom; on the flip book a drag turns the page instead
        var sx = 0, sy = 0, at = function (e) { var r = im.getBoundingClientRect(); return e.detail === 0 ? null : { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
        im.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
        im.addEventListener('click', function (e) { if (Math.abs(e.clientX - sx) < 6 && Math.abs(e.clientY - sy) < 6) openZoom(n, at(e)); });
      }
      (byPage[n] || []).forEach(function (h) {
        var b = h.box, a = el(h.kind === 'soon' ? 'button' : 'a', 'etm-hs etm-k-' + h.kind  + (h.dot ? ' d-' + h.dot : '') + (h.kind === 'product' && h.price_circle ? ' has-stamp' : ''));   /* has-stamp: the price stamp is the tap affordance, no "+" dot */ a.setAttribute('data-h', h.id);
        a.style.cssText = 'left:' + b[0] + '%;top:' + b[1] + '%;width:' + (b[2] - b[0]) + '%;height:' + (b[3] - b[1]) + '%';
        a.setAttribute('aria-label', h.kind === 'goto' ? 'روح لصفحة ' + h.target + ': ' + h.title : isOffer(h) ? said(h) : h.title);
        var dotEl = el('span', 'etm-dot', h.kind === 'goto' ? I.l : h.kind === 'store' ? I.bag : lu(LU.plus, 20, 3));
        if (h.kind === 'product' && h.dot_at && b[2] > b[0] && b[3] > b[1]) { dotEl.style.left = 'calc(' + ((h.dot_at[0] - b[0]) / (b[2] - b[0]) * 100).toFixed(2) + '% - 12px)'; dotEl.style.top = 'calc(' + ((h.dot_at[1] - b[1]) / (b[3] - b[1]) * 100).toFixed(2) + '% - 12px)'; dotEl.style.right = dotEl.style.bottom = 'auto'; }   // data picks the spot: a bottom corner, nudged off printed labels and away from the price stamps
        if (h.kind !== 'soon') a.appendChild(dotEl);
        if (h.kind === 'soon') {
          a.type = 'button'; a.setAttribute('aria-haspopup', 'dialog');
          a.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); openSheet(h, view === 'list' ? 'page' : view, a); });
        } else if (h.kind === 'product') {
          a.href = h.url; a.setAttribute('aria-haspopup', 'dialog');
          if (!touch) { a.addEventListener('mouseenter', function () { tipShow(h, a); }); a.addEventListener('mouseleave', tipHide); a.addEventListener('focus', function () { tipShow(h, a); }); a.addEventListener('blur', tipHide); }
          a.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); openSheet(h, view === 'list' ? 'page' : view, a); });
          a.addEventListener('mouseenter', function () { hl(h.id, true); }); a.addEventListener('mouseleave', function () { hl(h.id, false); });
        } else if (h.kind === 'goto') {
          a.href = '#p=' + h.target;
          a.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); goal(h, n, 'hotspot'); });
        } else if (h.kind === 'store') {
          a.href = utm(STORE_URL, 'back_cover'); newTab(a); a.addEventListener('click', function (ev) { ev.stopPropagation(); track('magazine_store_click', { magazine_page: n, creative_slot: 'back_cover' }, true); });
        }
        d.appendChild(a);
      });
      (byPage[n] || []).forEach(function (h) { if (h.kind === 'product' && h.price_circle) addStamp(d, h, view); });
      if (PWO) PWO.observe(d); else d.style.setProperty('--pw', w + 'px');
      return d;
    }

    /* -------- mobile / narrow -------- */
    var SEC = data.sections || {}, SECS = data.sections_short || {};
    var list = el('div', 'etm-list'), chips = el('div', 'etm-chips');
    // r7: phones turn pages like a magazine (default) or scroll one long column; the reader's choice is remembered
    var MK = 'etm_mode', MODE = 'turn'; try { var mv0 = localStorage.getItem(MK); if (mv0 === 'scroll' || mv0 === 'turn') MODE = mv0; } catch (x) {}
    function phone() { return !window.matchMedia('(min-width: 900px)').matches; }
    function turnOn() { return MODE === 'turn' && phone(); }
    function modeName() { return wide() ? 'flip' : turnOn() ? 'turn' : NOFLIP && !phone() ? 'column' : 'scroll'; }
    var modeBtn = el('button', 'etm-mode'); modeBtn.type = 'button';
    function drawModeBtn() {
      var t = MODE === 'turn';
      modeBtn.innerHTML = t ? lu('<path d="M12 3v18"/><path d="m8 7 4-4 4 4"/><path d="m8 17 4 4 4-4"/>', 18, 2.2) + '<span>تمرير<br>عمودي</span>' : lu('<path d="M3 12h18"/><path d="m7 8-4 4 4 4"/><path d="m17 8 4 4-4 4"/>', 18, 2.2) + '<span>تقليب<br>الصفحات</span>';
      modeBtn.setAttribute('aria-label', t ? 'طريقة العرض: تقليب الصفحات. بدّل إلى التمرير العمودي' : 'طريقة العرض: تمرير عمودي. بدّل إلى تقليب الصفحات');
    }
    drawModeBtn();
    /* R4: the phone list is built only when a narrow screen needs it (on desktop it is never shown: ~0.6 s of main-thread work saved at 4x CPU) */
    var listBuilt = false;
    function ensureList() {
      if (listBuilt) return; listBuilt = true;
    for (var c = 1; c <= N; c++) { (function (p) { var b = el('button', 'etm-chip2', '<img src="' + esc(sized(srcs[p - 1], 240)) + '" alt="" loading="lazy"><span>' + p + '</span>' + (SECS[p] ? '<em>' + esc(SECS[p]) + '</em>' : '')); b.type = 'button'; b.setAttribute('aria-label', 'صفحة ' + p + (SEC[p] ? ' – ' + SEC[p] : '')); b.onclick = function () { mark(p); go(p); }; chips.appendChild(b); })(c); }
      var navrow = el('div', 'etm-navrow'); navrow.appendChild(modeBtn); navrow.appendChild(chips); list.appendChild(navrow);
      for (var n = 1; n <= N; n++) {
        var pg = el('article', 'etm-pg'); pg.id = 'etm-p' + n; pg.appendChild(pageNode(n, 'list', 900));
        if (n === 1 && N > 1) { var go1 = el('button', 'etm-start', 'ابدأ التسوّق ' + I.l); go1.type = 'button'; go1.onclick = function () { track('magazine_start_click', {}); go(2); }; pg.appendChild(go1); }
        if (n === 2) { var seenTip = false; try { seenTip = !!localStorage.getItem('etm_hint'); } catch (x) {} if (!seenTip) pg.insertBefore(el('p', 'etm-tipline', 'اضغط على أي منتج تشوف تفاصيله'), pg.firstChild); }
        var its = liveFirst((byPage[n] || []).filter(isOffer));
        if (its.length) {
          var shop = el('div', 'etm-shop', '<h3>منتجات الصفحة (' + its.length + ')</h3>'), wrap = el('div', 'etm-items');
          its.forEach(function (h) { wrap.appendChild(item(h, 'page_' + h.page + '_strip')); });
          shop.appendChild(wrap); pg.appendChild(shop);
        }
        var gl = (byPage[n] || []).some(function (h) { return h.kind === 'goto'; }) ? Object.keys(SEC).map(Number).filter(function (q) { return q > 1 && q < N; }).sort(function (a, b) { return a - b; }).map(function (q) { return { id: 'toc' + q, kind: 'goto', target: q, title: SEC[q], page: n }; }) : [];   // r3: one row per section page, no repeats, page 11 included
        if (gl.length) {   // R4: the printed goal lines are 19-24 px tall on a phone; the same six jumps as 44 px+ chips under the page
          var gw = el('div', 'etm-goals', '<h3>في هذا العدد</h3>'), gx = el('div', 'gl');
          gl.forEach(function (h, i) { var tp = h.target, bt = el('button', 'gc', '<b>' + (i + 1) + '</b><span>' + esc(h.title) + '</span><em>ص <bdi>' + tp + '</bdi></em>'); bt.type = 'button'; bt.onclick = function () { goal(h, h.page, 'toc_chip'); }; gx.appendChild(bt); });
          gw.appendChild(gx); pg.appendChild(gw);
        }
        list.appendChild(pg);
      }
      list.appendChild(el('p', 'etm-note', esc(data.note) + ' · اضغط على الصفحة للتكبير' + ' · السعر المعتمد هو سعر المتجر وقت الطلب'));
      var c0 = document.getElementById('etm-p' + curList) || list.querySelector('.etm-pg'); if (c0) c0.classList.add('cur');
      watchList();
    }
    var fnav = el('nav', 'etm-fnav', '<button type="button" aria-label="الصفحة السابقة">' + I.r + '</button><span aria-live="polite">صفحة 1 من ' + N + '</span><button type="button" aria-label="الصفحة التالية">' + I.l + '</button>'); fnav.setAttribute('aria-label', 'تصفّح الصفحات');
    document.body.appendChild(fnav);
    var curList = 1, userMoved = false, hashT = null, PGI = root.querySelector('.etm-pgi'), SK = 'etm_last_' + (data.id || 'ed');
    function parseHash(h) { var m = /^#(?:p=?|etm-p)(\d+)$/.exec(h || ''); var n = m ? +m[1] : 0; return n >= 1 && n <= N ? n : 0; }
    var INITO = parseOffer(location.hash), INITP = INITO ? HBY[INITO].page : parseHash(location.hash), HASHLOCK = !!INITO || INITP > 1;   // a deep link is pending: leave the URL alone until we have gone there
    if (!INITP) { try { var nv = performance.getEntriesByType && performance.getEntriesByType('navigation')[0]; if (nv && nv.type === 'back_forward') { INITP = +sessionStorage.getItem(SK) || 0; HASHLOCK = INITP > 1; } } catch (x) {} }   // back from the store (no bfcache): reopen the last page read
    try { if (history.state && history.state.etm) history.replaceState(null, ''); } catch (x) {}
    function syncHash(p, now) {   // keep «#p=N» in the address bar (replaceState: no history entries) so back / reload / share return to the page being read
      if (HASHLOCK || anyOpen()) return; clearTimeout(hashT);
      var run = function () { try { var h = p > 1 ? '#p=' + p : ''; if (h !== location.hash) history.replaceState(history.state, '', location.pathname + location.search + h); } catch (x) {} try { sessionStorage.setItem(SK, String(p)); } catch (x) {} };
      if (now) run(); else hashT = setTimeout(run, 180);
    }
    function barH() { var a = root.querySelector('.etm-acts'); return wide() || !a ? 0 : a.offsetHeight; }
    function curFromScroll() {   // the page under a line just below the sticky bar
      if (turnOn()) return curList;   // r7: page turning: the page on screen is the current one
      var probe = (parseFloat(root.style.getPropertyValue('--etm-top')) || 0) + barH() + 110, cur = 1;
      [].forEach.call(list.querySelectorAll('.etm-pg'), function (a, i) { if (a.getBoundingClientRect().top <= probe) cur = i + 1; });
      return cur;
    }
    function updateCur(p) {
      if (wide() || anyOpen()) return; p = p || curFromScroll();
      if (PGI && PGI.__p === p) return;
      curList = p; if (PGI) { PGI.__p = p; PGI.firstChild.nodeValue = 'ص '; PGI.querySelector('bdi').textContent = p + '/' + N; PGI.setAttribute('aria-label', 'الأقسام، الصفحة ' + p + ' من ' + N); }
      fnav.children[1].textContent = 'صفحة ' + p + ' من ' + N + (SEC[p] ? ' · ' + SEC[p] : ''); [].forEach.call(chips.children, function (b, i) { b.classList.toggle('on', i + 1 === p); });
      fnavShow(); syncHash(p); tnavPaint();
    }
    function mark(p) { try { if (!HIST && p !== readingPage()) { syncHash(readingPage(), true); history.pushState({ etmJump: 1 }, '', location.pathname + location.search + (p > 1 ? '#p=' + p : '')); } } catch (x) {} }   // a jump: Back returns to the page it started from
    var LEFT = false;
    function leaveCover(p) { if (!LEFT && p !== readingPage()) { LEFT = true; mark(p); } }   // turning pages keeps one history entry, so the first Back returns to the page the turning started from
    var TURNHOW = '', DESKTURN = null;
    function readingPage() { return flip && wide() ? spread(flip.getCurrentPageIndex())[0] : curList; }
    ['touchstart', 'wheel', 'mousedown', 'keydown'].forEach(function (t) { window.addEventListener(t, function () { userMoved = true; }, { passive: true, capture: true }); });
    var scRaf = 0, lastSt = 0;
    window.addEventListener('scroll', function () { if (scRaf || wide()) return; scRaf = requestAnimationFrame(function () { scRaf = 0; var n = Date.now(); if (n - lastSt > 400) { lastSt = n; stickyTop(); } updateCur(); }); }, { passive: true });
    var secm = el('div', 'etm-secm'); secm.setAttribute('role', 'menu'); secm.hidden = true; document.body.appendChild(secm);   // r4: the toolbar's page counter opens the section index (the floating pill shows only between sections)
    function secClose() { if (secm.hidden) return; secm.hidden = true; if (PGI) PGI.setAttribute('aria-expanded', 'false'); }
    function secOpen() {
      secm.innerHTML = '';
      [1].concat(Object.keys(SEC).map(Number).filter(function (q) { return q > 1 && q < N; }).sort(function (a, b) { return a - b; })).forEach(function (q) {
        var b = el('button', q === curList ? 'on' : null, '<span>' + esc(q === 1 ? 'الغلاف' : SEC[q]) + '</span><em>ص <bdi>' + q + '</bdi></em>'); b.type = 'button'; b.setAttribute('role', 'menuitem');
        b.onclick = function () { secClose(); track('magazine_toc_click', { magazine_page: curList, target_page: q, creative_slot: 'toolbar_sections' }); mark(q); go(q); }; secm.appendChild(b);
      });
      if (phone()) { var md = el('button', 'md', '<span>' + (MODE === 'turn' ? 'تمرير عمودي' : 'تقليب الصفحات') + '</span><em>' + (MODE === 'turn' ? '↕' : '↔') + '</em>'); md.type = 'button'; md.setAttribute('role', 'menuitem');   // r7: the reading mode, reachable from anywhere in the column
        md.onclick = function () { secClose(); modeBtn.click(); }; secm.appendChild(md); }
      var r = PGI.getBoundingClientRect(); secm.style.top = Math.round(r.bottom + 6) + 'px'; secm.hidden = false; PGI.setAttribute('aria-expanded', 'true'); var f = secm.querySelector('.on') || secm.firstChild; if (f) f.focus();
    }
    if (PGI) PGI.onclick = function (ev) { ev.stopPropagation(); if (secm.hidden) secOpen(); else secClose(); };
    document.addEventListener('click', function (ev) { if (!secm.contains(ev.target)) secClose(); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !secm.hidden) { secClose(); if (PGI) PGI.focus(); } });
    window.addEventListener('scroll', function () { if (!secm.hidden && document.activeElement && !secm.contains(document.activeElement)) secClose(); }, { passive: true });
    fnav.children[0].onclick = function () { go(Math.max(1, curList - 1)); };
    fnav.children[2].onclick = function () { go(Math.min(N, curList + 1)); };

    /* -------- r7: phone page turning -------- */
    var tnav = el('nav', 'etm-tnav', '<button type="button" class="pv" aria-label="الصفحة السابقة">' + I.r + '</button><div class="mid"><span class="ct" aria-live="polite">صفحة 1 من ' + N + '</span><span class="dots" aria-hidden="true">' + new Array(N + 1).join('<i></i>') + '</span></div><button type="button" class="nx" aria-label="الصفحة التالية">' + I.l + '</button>');
    tnav.setAttribute('aria-label', 'تقليب الصفحات'); document.body.appendChild(tnav);
    var HK = 'etm_swipe_hint', swHint = true; try { swHint = !localStorage.getItem(HK); } catch (x) {}
    function tnavPaint() {
      var p = curList; tnav.querySelector('.ct').textContent = 'صفحة ' + p + ' من ' + N;
      [].forEach.call(tnav.querySelectorAll('.dots i'), function (d, i) { d.classList.toggle('on', i + 1 === p); });
      var ht = tnav.querySelector('.ht'); if (swHint && !ht) tnav.querySelector('.dots').insertAdjacentHTML('beforebegin', '<span class="ht">اسحب الصفحة عشان تقلّبها</span>'); else if (!swHint && ht) ht.remove();
      tnav.querySelector('.dots').hidden = swHint;
      tnav.querySelector('.pv').disabled = p <= 1; tnav.querySelector('.nx').disabled = p >= N;
    }
    function turnTo(p, o) {   // o: {anim, method}: show page p alone; method = swipe / arrow / key (a reader's turn, tracked)
      o = o || {}; ensureList(); p = Math.max(1, Math.min(N, p));
      var from = curList, nx = document.getElementById('etm-p' + p); if (!nx) return; if (o.method) leaveCover(p);
      [].forEach.call(list.querySelectorAll('.etm-pg'), function (a) { if (a !== nx) a.classList.remove('cur', 'in-next', 'in-prev'); a.style.transform = ''; });
      nx.classList.add('cur');
      if (o.anim && !RM && from !== p) { nx.classList.remove('in-next', 'in-prev'); void nx.offsetWidth; nx.classList.add(p > from ? 'in-next' : 'in-prev'); setTimeout(function () { nx.classList.remove('in-next', 'in-prev'); }, 400); }
      curList = p; if (PGI) PGI.__p = 0; updateCur(p); tnavPaint();
      if (!o.stay) { var top = stickyTop() + barH(), r = nx.getBoundingClientRect(); if (Math.abs(r.top - top) > 1) window.scrollTo(0, window.pageYOffset + r.top - top); }   // the whole new page in view: its top right under the toolbar (the page header scrolls away)
      [p - 1, p + 1, p + 2].forEach(function (q) { var im = list.querySelector('#etm-p' + q + ' .etm-page>img'); if (im && im.loading === 'lazy') im.loading = 'eager'; });   // the neighbours are ready before the next turn
      if (o.method && from !== p) {
        track('magazine_page_turn', { magazine_page: p, from_page: from, magazine_view: 'turn', creative_slot: o.method });
        if (swHint && o.method === 'swipe') { swHint = false; try { localStorage.setItem(HK, '1'); } catch (x) {} tnavPaint(); }
      }
    }
    tnav.querySelector('.pv').onclick = function () { turnTo(curList - 1, { anim: true, method: 'arrow' }); };
    tnav.querySelector('.nx').onclick = function () { turnTo(curList + 1, { anim: true, method: 'arrow' }); };
    // swipe on the page art. Arabic reading order: the next page lies to the LEFT, so dragging the page to the RIGHT turns forward (like an Arabic book)
    var sw = null, SWIPED = 0;
    function pinched() { return !!window.visualViewport && visualViewport.scale > 1.05; }
    list.addEventListener('pointerdown', function (e) {
      if (!e.isPrimary || pinched()) { if (sw) { sw.pg.style.transform = ''; sw = null; } return; }   // two fingers or a pinch-zoomed page: the reader is looking around, not turning
      if (!turnOn() || anyOpen() || (e.pointerType === 'mouse' && e.button)) return;
      var art = e.target.closest && e.target.closest('.etm-pg.cur .etm-page'); if (!art) { sw = null; return; }
      sw = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId, pg: art.parentNode, dx: 0, on: false };
    });
    list.addEventListener('pointermove', function (e) {
      if (!sw || e.pointerId !== sw.id) return; if (pinched()) { sw.pg.style.transform = ''; sw = null; return; }
      var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (!sw.on) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) { sw.on = true; sw.pg.classList.remove('back'); } else if (Math.abs(dy) > 14) { sw = null; return; } else return; }
      var edge = (dx > 0 && curList >= N) || (dx < 0 && curList <= 1);
      sw.dx = edge ? dx * 0.25 : dx;
      if (!RM) sw.pg.style.transform = 'translateX(' + sw.dx.toFixed(1) + 'px)';
    });
    function swEnd(e) {
      if (!sw || e.pointerId !== sw.id) return; var s = sw; sw = null; if (!s.on) return;
      var dx = e.clientX - s.x, v = Math.abs(dx) / Math.max(1, Date.now() - s.t), to = curList + (dx > 0 ? 1 : -1);
      SWIPED = Date.now();
      if (e.type !== 'pointercancel' && (Math.abs(dx) > s.pg.clientWidth * 0.2 || (Math.abs(dx) > 40 && v > 0.3)) && to >= 1 && to <= N) { s.pg.style.transform = ''; turnTo(to, { anim: true, method: 'swipe' }); }
      else { s.pg.classList.add('back'); s.pg.style.transform = ''; setTimeout(function () { s.pg.classList.remove('back'); }, 260); }
    }
    list.addEventListener('pointerup', swEnd); list.addEventListener('pointercancel', swEnd);
    list.addEventListener('click', function (e) { if (Date.now() - SWIPED < 350) { e.preventDefault(); e.stopPropagation(); } }, true);   // the end of a swipe is not a tap on a product
    function applyMode(how) {
      var on = turnOn(); MODEG = modeName();
      root.classList.toggle('etm-turn', MODE === 'turn'); document.body.classList.toggle('etm-turning', on); drawModeBtn();
      box.style.minHeight = on ? '0px' : '';   // one page at a time: the 3000 px reserved for the long column would leave an empty screen under the page
      if (!listBuilt) return;
      if (on) { fnav.classList.remove('show'); turnTo(curList, { stay: !how }); }
      else { [].forEach.call(list.querySelectorAll('.etm-pg'), function (a) { a.classList.remove('in-next', 'in-prev'); a.style.transform = ''; }); if (how) { var p = curList; setTimeout(function () { go(p, true); updateCur(p); }, 30); } }
    }
    modeBtn.onclick = function () {
      var p = curList; MODE = MODE === 'turn' ? 'scroll' : 'turn'; try { localStorage.setItem(MK, MODE); } catch (x) {}
      applyMode('toggle'); curList = p;
      track('magazine_mode_change', { magazine_page: p, magazine_view: MODE });
      try { modeBtn.focus({ preventScroll: true }); } catch (x) {}
    };

    /* -------- desktop -------- */
    var desk = el('div', 'etm-desk');
    desk.innerHTML = '<div class="etm-dwrap"><div class="etm-main"><div class="etm-stage"><button type="button" class="etm-arrow prev" aria-label="الصفحة السابقة">' + I.r + '</button><div class="etm-book"></div><button type="button" class="etm-arrow next" aria-label="الصفحة التالية">' + I.l + '</button><span class="etm-pno" aria-live="polite"></span></div></div>' +
      '<aside class="etm-side"><h3></h3><p></p><div class="etm-items"></div></aside><div class="etm-thumbs"></div></div><p class="etm-note">' + esc(data.note) + ' · قلّب بالأسهم أو اسحب طرف الصفحة' + ' · السعر المعتمد هو سعر المتجر وقت الطلب' + '</p>';
    var thumbs = desk.querySelector('.etm-thumbs');
    for (var t = 1; t <= N; t++) { (function (p) { var b = el('button', 'etm-th'); b.type = 'button'; b.setAttribute('aria-label', 'روح لصفحة ' + p); b.innerHTML = '<img src="' + esc(sized(srcs[p - 1], 240)) + '" alt="" width="40" height="55">'; b.onclick = function () { mark(p); go(p); }; thumbs.appendChild(b); })(t); }

    if (wide()) desk.querySelector('.etm-stage').style.height = (Math.max(480, Math.min(window.innerHeight - 234, 1000)) + 44) + 'px';   // provisional height before the first layout, so measuring does not paint a short stage; refined right after
    root.appendChild(desk); root.appendChild(list);
    box.innerHTML = ''; box.appendChild(root);

    function bottomBar() { try { var y = innerHeight - 4, els = document.elementsFromPoint(innerWidth / 2, y), h = 0; els.forEach(function (e) { if (e.closest && e.closest('.etm-fnav,.etm-tnav,.etm-secm,.etm-toast,.etm-sheet,.etm-drw,.etm-lb')) return; for (var n = e; n && n !== document.body; n = n.parentElement) { var cs = getComputedStyle(n); if (cs.position === 'fixed' || cs.position === 'sticky') { var r = n.getBoundingClientRect(); if (r.bottom >= innerHeight - 2 && r.height < innerHeight / 3) h = Math.max(h, innerHeight - r.top); break; } } }); document.documentElement.style.setProperty('--etm-bb', h + 'px'); } catch (x) {} }
    function stickyTop() {
      var top = 0, vw = window.innerWidth;
      // any element pinned to the top edge across most of the width (the store's header, announcement bar...), whatever its class name
      [].forEach.call(document.elementsFromPoint ? document.elementsFromPoint(vw / 2, 2).concat(document.elementsFromPoint(vw / 2, 40), document.elementsFromPoint(vw / 2, 90)) : [], function (h) {
        for (var e = h; e && e !== document.body; e = e.parentElement) {
          if (root.contains(e) || /etm-/.test(e.className)) return;
          var cs = getComputedStyle(e);
          if (cs.position === 'fixed' || cs.position === 'sticky') {
            var r = e.getBoundingClientRect();
            if (r.top <= 1 && r.width > vw * 0.6 && r.height < window.innerHeight / 2 && r.bottom > top) top = r.bottom;
            return;
          }
        }
      });
      root.style.setProperty('--etm-top', Math.round(top) + 'px'); return Math.round(top);
    }

    var seen = {}, OFFERLINK = false;
    function pulse(node) {   // R4: once, the 3 stamps (or, on a page without prices, dots) nearest the middle of the screen, staggered
      if (RM) return;
      var c = [].slice.call(node.querySelectorAll('.etm-stamp')); if (!c.length) c = [].slice.call(node.querySelectorAll('.etm-hs:not(.has-stamp) .etm-dot'));
      var my = window.innerHeight / 2, mx = window.innerWidth / 2;
      c.map(function (e) { var r = e.getBoundingClientRect(); return { e: e, d: Math.abs(r.top + r.height / 2 - my) + Math.abs(r.left + r.width / 2 - mx) * .3 }; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 3).forEach(function (x, i) { x.e.style.setProperty('--dl', (0.5 + i * 0.12).toFixed(2) + 's'); x.e.classList.add('pls'); });
    }
    function seenPage(p, v) {
      [].forEach.call(root.querySelectorAll('.etm-page[data-page="' + p + '"]'), function (x) { x.classList.add('etm-seen'); if (!seen[p]) { x.classList.add('etm-pulse'); if (x.offsetParent) pulse(x); } });   // one ring pulse on a few stamps the first time a page is seen
      if (seen[p]) return; seen[p] = 1; track('magazine_page_view', { magazine_page: p, magazine_view: v });
      var offs = (byPage[p] || []).filter(isOffer);   // r2: per-product impressions (view_item_list), so tap rate per product can be computed
      if (offs.length) { var ln = 'صفحة ' + p + (SEC[p] ? ' · ' + SEC[p] : ''), its = offs.map(function (h, i) { return { item_id: h.pid || h.id, item_name: h.title, price: h.price, index: i, item_category: h.cat || '', item_list_id: 'magazine_p' + p, item_list_name: ln, promotion_id: h.id, item_variant: h.kind === 'soon' ? 'soon' : 'live' }; });
        var ev = { item_list_id: 'magazine_p' + p, item_list_name: ln, magazine_page: p, magazine_view: v, items: its }; if (ON_STORE) ev.ecommerce = { item_list_id: ev.item_list_id, item_list_name: ln, items: its }; track('view_item_list', ev); }
    }
    var io = null;
    function watchList() {   // page-view / current-page observers for the phone list (called when the list is built)
      if (!io) return;
      [].forEach.call(list.querySelectorAll('.etm-pg'), function (x) { io.observe(x.querySelector('.etm-page') || x); });   // r3: the art (a 1500 px section never reached 45 % on a 320 px phone)
      var stb = list.querySelector('.etm-start'); if (stb) new IntersectionObserver(function (es) { STARTVIS = es[0].isIntersecting; if (!anyOpen()) fnavShow(); }).observe(stb);
    }
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var p = +(e.target.getAttribute('data-page') || e.target.id.replace('etm-p', '')); updateCur(); if (!anyOpen()) fnavShow(); seenPage(p, turnOn() ? 'turn' : 'list'); } }); }, { threshold: 0.45 });
      new IntersectionObserver(function (es) { LISTIN = es[0].isIntersecting; if (!anyOpen()) fnavShow(); }, { rootMargin: '-140px 0px -45% 0px' }).observe(list);
    }

    if (!wide()) ensureList();
    applyMode();   // r7: turn / scroll classes and the tracked mode, before the first page view
    var flip = null, bookEl = desk.querySelector('.etm-book'), pw = 0, DIMS = null;
    function wide() { return !NOFLIP && window.matchMedia('(min-width: 900px)').matches; }
    var FCLEAR = true, fT = 0;
    function fnavClear() {
      var r = fnav.getBoundingClientRect(), dy = fnav.classList.contains('show') ? 0 : 20, bad = false;
      var xs = []; for (var sx = r.left - 6; sx <= r.right + 6; sx += 14) xs.push(sx);
      xs.forEach(function (x) { [r.top - dy - 6, r.top - dy + 4, (r.top + r.bottom) / 2 - dy, r.bottom - dy - 4, r.bottom - dy + 6].forEach(function (y) {
        if (bad || y < 0 || y > innerHeight) return; (document.elementsFromPoint(x, y) || []).forEach(function (e) { if (!bad && e.closest && !e.closest('.etm-fnav') && e.closest('.etm-hs,.etm-stamp,.etm-it,.etm-pg a,.etm-pg button,.etm-tipline,.etm-start')) bad = true; }); }); });
      return !bad;
    }
    window.addEventListener('scroll', function () { if (wide()) return; if (fnav.classList.contains('show')) fnav.classList.remove('show'); clearTimeout(fT); fT = setTimeout(function () { FCLEAR = fnavClear(); fnavShow(); }, 260); }, { passive: true });
    function fnavShow() { var ok = LISTIN && !STARTVIS && curList >= 2 && !wide() && !anyOpen() && !turnOn(); if (ok) FCLEAR = fnavClear(); fnav.classList.toggle('show', ok && FCLEAR); }
    function spread(idx) { var left = N - idx, ps = [left - 1, left].filter(function (p) { return p >= 1 && p <= N; }); if (idx === N - 1) ps = [1]; if (idx === 0) ps = [N]; return ps; }
    // R4: the book's size is decided once, at mount, from the room under the header; the stage gets its final height right away, so StPageFlip loading later moves nothing
    function deskDims() {
      var stage = desk.querySelector('.etm-stage'), top = stickyTop(), bar = root.querySelector('.etm-bar'), thumbsH = 12 + 59;
      var rt = root.getBoundingClientRect().top + window.pageYOffset, start = Math.min(rt, top + 10);   // on the store the page is scrolled to the magazine (go() does it), so its top sits under the sticky header
      var avail = stage.clientWidth - 108, h = Math.max(480, Math.min(window.innerHeight - start - (bar.offsetHeight + 8) - thumbsH - 44 - 4, 1000)), w = Math.round(h / R);
      if (w * 2 > avail) { w = Math.floor(avail / 2); h = Math.round(w * R); }
      return { w: w, h: h };
    }
    function paintSide(ps) {
      var side = desk.querySelector('.etm-side'), wrap = side.querySelector('.etm-items'), pr = [];
      var had = {}; ps.slice().sort(function (a, b) { return a - b; }).forEach(function (p) { liveFirst(byPage[p] || []).forEach(function (h) { if (!had[h.id]) { had[h.id] = 1; pr.push(h); } }); });
      var cover = ps.length === 1 && ps[0] === 1 && isLive;
      if (cover) {   // cover: the offers repeated on the cover; if there are none, the first four of the book
        var pick = pr.length ? pr.map(function (h) { return ALL[h.id] || h; }).slice(0, 4) : allProducts.slice(0, 4);
        side.querySelector('h3').textContent = 'أبرز المنتجات'; side.querySelector('p').textContent = 'اضغط على أي منتج تشوف تفاصيله · قلّب وشوف الباقي'; side.querySelector('p').style.display = '';
        wrap.innerHTML = ''; pick.forEach(function (h) { wrap.appendChild(item(h, 'cover_top_offers')); }); return;
      }
      side.querySelector('h3').textContent = pr.length ? 'في ' + (ps.length > 1 ? 'الصفحتين دول' : 'الصفحة دي') + ' (' + pr.length + ')' : 'تصفّح الصفحات';
      side.querySelector('p').textContent = 'حرّك الماوس على المنتج تشوف مكانه · اضغط على الصفحة تكبّرها'; side.querySelector('p').style.display = pr.length ? '' : 'none';
      wrap.innerHTML = ''; pr.forEach(function (h) { wrap.appendChild(item(h, 'spread_panel')); });
      if (!pr.length) wrap.innerHTML = '<p style="color:' + C.mute + ';font-size:13px;margin:0">قلّب الصفحات وهتلاقي منتجاتها هنا، أو افتح «كل المنتجات».</p>';
    }
    function show(idx) {
      var ps = spread(idx);
      bookEl.style.transform = idx === N - 1 ? 'translateX(' + (pw / 2) + 'px)' : idx === 0 ? 'translateX(' + (-pw / 2) + 'px)' : 'none';
      desk.querySelector('.prev').disabled = idx >= N - 1; desk.querySelector('.next').disabled = idx <= 0;
      desk.querySelector('.etm-pno').textContent = (ps.length > 1 ? 'صفحة ' + ps[0] + '–' + ps[1] : 'صفحة ' + ps[0]) + ' من ' + N;
      [].forEach.call(thumbs.children, function (b, i) { b.classList.toggle('on', ps.indexOf(i + 1) > -1); });
      paintSide(ps);
      if (ps.length > 1) { var pr0 = bookEl.querySelector('.etm-page[data-page="' + ps[0] + '"]'), pl1 = bookEl.querySelector('.etm-page[data-page="' + ps[1] + '"]');
        if (pr0 && pl1 && pr0.parentNode === pl1.parentNode && (pl1.compareDocumentPosition(pr0) & Node.DOCUMENT_POSITION_PRECEDING) === 0) pr0.parentNode.insertBefore(pr0, pl1); }   // r2: RTL reading order
      ps.forEach(function (p) { seenPage(p, 'flip'); }); syncHash(ps[0]);
      var nx = Math.max.apply(null, ps);   // R4: this spread and the NEXT one only; everything else stays lazy
      ps.concat([nx + 1, nx + 2]).forEach(function (p) {
        var im = bookEl.querySelector('.etm-page[data-page="' + p + '"]>img'); if (im && im.loading === 'lazy') im.loading = 'eager';
      });
    }
    var pendingGo = 0;
    function go(p, instant) {
      if (turnOn()) { turnTo(p, { anim: !instant }); return; }
      if (wide() && !flip) { pendingGo = p; return; }
      if (flip && wide()) { var i = Math.max(0, Math.min(N - 1, N - p)); HASHLOCK = false; TURNHOW = 'jump'; flip.turnToPage(i); show(flip.getCurrentPageIndex()); window.scrollTo({ top: root.getBoundingClientRect().top + window.scrollY - stickyTop() - 10, behavior: RM || instant ? 'auto' : 'smooth' }); }
      else { var tEl = document.getElementById('etm-p' + p); if (tEl) { stickyTop(); tEl.scrollIntoView({ behavior: RM || instant ? 'auto' : 'smooth', block: 'start', inline: 'nearest' }); } }
    }
    function buildFlip() {
      if (flip || !wide() || !window.St) return;
      var dm = DIMS || deskDims(), w = dm.w, h = dm.h;
      pw = w;
      for (var i = N; i >= 1; i--) { var pn = pageNode(i, 'flip', 1996); pn.setAttribute('data-density', (i === 1 || i === N) ? 'hard' : 'soft'); bookEl.appendChild(pn); }
      flip = new St.PageFlip(bookEl, { width: w, height: h, size: 'fixed', showCover: true, mobileScrollSupport: false, maxShadowOpacity: 0.3, usePortrait: false, startPage: N - 1, clickEventForward: true, disableFlipByClick: true, flippingTime: RM ? 1 : 420 });
      flip.loadFromHTML(bookEl.querySelectorAll('.etm-page'));
      var lastPg = 1;
      flip.on('flip', function (e) {
        var how = TURNHOW || 'drag', was = lastPg, now = spread(e.data)[0]; TURNHOW = ''; if (how === 'drag' && !LEFT && !HIST && now !== was) { LEFT = true; try { history.pushState({ etmJump: 1 }, '', location.pathname + location.search + (now > 1 ? '#p=' + now : '')); } catch (x) {} } show(e.data); lastPg = spread(e.data)[0];
        if (how !== 'jump' && how !== 'back' && was !== lastPg) track('magazine_page_turn', { magazine_page: lastPg, from_page: was, magazine_view: 'flip', creative_slot: how });
      });
      function deskTurn(d, how) { var at = flip.getCurrentPageIndex(), sp = spread(at), to = d > 0 ? Math.max.apply(null, sp) + 1 : Math.min.apply(null, sp) - 1; if (to < 1 || to > N) return; TURNHOW = how; leaveCover(to); if (d > 0) flip.flipPrev(); else flip.flipNext(); }   // reading order is right-to-left
      DESKTURN = deskTurn;
      show(N - 1);
      if (pendingGo) { var pg0 = pendingGo; pendingGo = 0; setTimeout(function () { go(pg0); }, 50); }
      desk.querySelector('.next').onclick = function () { deskTurn(1, 'arrow'); };
      desk.querySelector('.prev').onclick = function () { deskTurn(-1, 'arrow'); };
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeTop(); return; }
      if (turnOn() && !anyOpen() && !/input|textarea|select/i.test((e.target || {}).tagName || '') && !e.altKey && !e.ctrlKey && !e.metaKey) {   // r7: RTL, as the desktop book: left = next
        if (e.key === 'ArrowLeft') { e.preventDefault(); turnTo(curList + 1, { anim: true, method: 'key' }); } else if (e.key === 'ArrowRight') { e.preventDefault(); turnTo(curList - 1, { anim: true, method: 'key' }); }
        return;
      }
      if (!flip || !wide() || anyOpen() || e.altKey || e.ctrlKey || e.metaKey || /input|textarea/i.test((e.target || {}).tagName || '')) return;
      if (e.key === 'ArrowLeft') DESKTURN(1, 'key'); if (e.key === 'ArrowRight') DESKTURN(-1, 'key');
    });
    function noFlip(e) {   // the page-flip library did not load or failed: the same pages as one scrolling column
      try { console.warn('[magazine] page flip unavailable', e && e.type || e); } catch (x) {}
      var want = pendingGo; NOFLIP = true; flip = null; pendingGo = 0; document.body.classList.add('etm-noflip'); root.classList.add('etm-noflip'); ensureList(); updateCur();
      if (want) setTimeout(function () { go(want, true); }, 100);   // a deep link was waiting for the book
    }
    function startFlip() { if (!wide() || flip) return; (window.St ? Promise.resolve() : load(FLIP_JS)).then(function () { if (!window.St) throw new Error('no St'); buildFlip(); }).catch(noFlip); }
    if (wide()) { DIMS = deskDims(); desk.querySelector('.etm-stage').style.height = (DIMS.h + 44) + 'px'; desk.style.setProperty('--etm-sh', (DIMS.h + 44 + 71) + 'px'); paintSide([1]); }   // reserve the stage and fill the cover panel before the flip library arrives
    startFlip(); var wasPhone = phone(); window.addEventListener('resize', function () { if (!wide()) ensureList(); startFlip(); if (lb.classList.contains('open')) lbSize(); if (phone() !== wasPhone) { wasPhone = phone(); applyMode(); } else MODEG = modeName(); });
    setTimeout(stickyTop, 300); setTimeout(stickyTop, 2000); setTimeout(bottomBar, 400); setTimeout(bottomBar, 2200); window.addEventListener('resize', bottomBar);

    root.querySelector('[data-a="share"]').onclick = function () {
      var p = readingPage(), url = location.origin + location.pathname + '?utm_source=share&utm_medium=magazine_share&utm_campaign=' + CAMPAIGN + (p > 1 ? '#p=' + p : '');
      track('magazine_share', { magazine_page: p });
      if (navigator.share) { navigator.share({ title: 'عطارة شوب - ' + data.name, url: url }).catch(function () {}); return; }
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('<span>اتنسخ رابط الصفحة ' + p + '</span>'); }).catch(function () { window.prompt('انسخ الرابط', url); });
    };
    var fb = root.querySelector('[data-a="full"]');
    if (!document.documentElement.requestFullscreen) fb.style.display = 'none';
    fb.onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {}); };
    if (!ON_STORE) [['header.top a', 'header'], ['footer a', 'footer']].forEach(function (q) { var a = document.querySelector(q[0]); if (!a || a.__etm) return; a.__etm = 1; a.href = utm(a.href, q[1]); newTab(a); a.addEventListener('click', function (ev) { track('magazine_store_click', { magazine_page: readingPage(), creative_slot: q[1] }, true); }); });
    var ab = root.querySelector('[data-a="all"]'); if (ab) ab.onclick = openDrawer;
    root.querySelector('[data-a="list"]').onclick = openList; badge();
    var opened1 = 'etm_open_' + (data.id || 'ed'), again = false;
    try { again = !!sessionStorage.getItem(opened1); sessionStorage.setItem(opened1, '1'); } catch (x) {}
    if (!again) track('magazine_open', { magazine_view: wide() ? 'flip' : turnOn() ? 'turn' : 'list', magazine_live: isLive, entry: (new URLSearchParams(location.search)).get('utm_source') || 'direct' });
    function restore(p) {   // deep link «#p=N» / «#etm-pN», or the last page read before leaving for the store
      go(p, true);
      if (!wide() && !turnOn()) [700, 1800].forEach(function (ms) { setTimeout(function () { if (userMoved) return; var t = document.getElementById('etm-p' + p); if (t && Math.abs(t.getBoundingClientRect().top - (stickyTop() + barH() + 8)) > 6) go(p, true); }, ms); });   // images / fonts settle: land exactly
      setTimeout(function () { HASHLOCK = false; updateCur(); syncHash(readingPage(), true); }, 2300);
    }
    function openOffer(id) {   // «#o=<hotspot id>»: go to the offer's page, light it up, then open its quick view
      var h = HBY[id], tries = 0; if (!h || anyOpen()) return;
      HASHLOCK = OFFERLINK = true;
      (function ready() {
        if (wide() && !flip && ++tries < 60) { setTimeout(ready, 150); return; }   // the page-flip library is still loading
        go(h.page, true);
        setTimeout(function () {
          var scope = wide() ? bookEl : list, marks = [].slice.call(scope.querySelectorAll('.etm-page[data-page="' + h.page + '"] [data-h="' + id + '"], .etm-page[data-page="' + h.page + '"] [data-stamp="' + id + '"]'));
          var target = scope.querySelector('.etm-page[data-page="' + h.page + '"] [data-stamp="' + id + '"]') || marks[0];
          if (target && !wide()) { var tr = target.getBoundingClientRect(); if (tr.top < stickyTop() + barH() || tr.bottom > window.innerHeight - 90) target.scrollIntoView({ block: 'center' }); }   // page top first; scroll further only if the offer is below the fold
          marks.forEach(function (m) { m.classList.add('etm-flash'); setTimeout(function () { m.classList.remove('etm-flash'); }, 2600); });
          setTimeout(function () {
            HASHLOCK = OFFERLINK = false;
            if (anyOpen()) return;
            var rp = readingPage(); setHash(rp > 1 ? '#p=' + rp : '');   // the entry under the quick view is the page being read: closing / back lands on it, no scroll
            openSheet(h, 'deeplink', target);
            setHash('#o=' + id);
          }, 900);
        }, 350);
      })();
    }
    window.addEventListener('hashchange', function () { var o = parseOffer(location.hash); if (o) { openOffer(o); return; } var q = parseHash(location.hash); if (q && q !== readingPage() && !anyOpen()) go(q); });
    if (INITO) openOffer(INITO); else if (INITP > 1) restore(INITP); else updateCur();
  }

  function start() {
    try {
      var box = document.querySelector('[data-etm-magazine]');
      if (!box || box.getAttribute('data-etm')) return;
      box.setAttribute('data-etm', '1'); var wv = window.innerWidth || 390; box.style.minHeight = (wv < 900 ? 3000 : 840) + 'px';   // R4: reserve the space the magazine will take (phone: the list is far taller, so the footer is never in view while it mounts)
      var durl = window.ETM_DATA_URL || BASE + 'data/current.json', pre = window.__etmPre; window.__etmPre = null;   // index.html starts the data request in <head>; fall back to a normal fetch
      (pre ? pre.then(function (r) { return r || fetch(durl, { cache: 'no-cache' }); }) : fetch(durl, { cache: 'no-cache' })).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) { mount(box, d); })
        .catch(function (e) { box.removeAttribute('data-etm'); box.style.minHeight = ''; try { console.warn('[magazine]', e); } catch (x) {} if (window.etmFail) window.etmFail(); });
    } catch (e) { try { console.warn('[magazine]', e); } catch (x) {} if (window.etmFail) window.etmFail(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
