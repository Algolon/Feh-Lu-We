// VIS-05G — watches the start of the test version and the phone measurement. Plain script, written into the page itself (vite.boot.ts), so it also
// speaks when the game's own files never arrive. No loading screen may last without saying what it waits for, how long, and what you can do.
//   step(name, seconds)   what happens now; after `seconds` without news it says so and offers the buttons, after three times that it gives up
//   guard(work)           the same promise, but it ends: with an error when the step takes too long, the drawing surface is lost or a file never comes
//   done() fail(error)    closes the screen; shows the error with the same buttons
(function () {
  var W = window, D = document, now = function () { return performance.now(); }, t0 = now();
  var S = { steps: [], files: {}, errors: [], blocks: [], info: {}, cur: null, seen: t0, state: 'laden', stop: [], big: 0, name: 'Openen' };
  var SCALE = +(W.__bootScale || 1), QUIET = 20000 * SCALE; // a file without a single new byte for this long is asked for again
  var sec = function (ms) { return Math.round(ms / 100) / 10; };
  var short = function (u) { u = String(u); return /^(data|blob):/.test(u) ? u.slice(0, 24) : u.split('?')[0].split('/').slice(-1)[0] || u; };
  var text = function (e) { return e && e.message ? (e.name && e.name !== 'Error' ? e.name + ': ' : '') + e.message : String(e); };
  var err = function (where, e) { if (S.errors.length < 40) S.errors.push({ s: sec(now() - t0), bij: S.cur ? S.cur.naam : '', waar: where, fout: text(e).slice(0, 300), plek: e && e.stack ? String(e.stack).split('\n').slice(1, 3).join(' ').slice(0, 240) : undefined }); };

  // ---- what goes wrong without anybody waiting for it
  W.addEventListener('error', function (e) {
    var t = e.target; if (t && t !== W && (t.src || t.href)) { err('bestand', new Error(short(t.src || t.href) + ' kon niet worden geladen')); if (t.tagName === 'SCRIPT' && S.state === 'laden') fail(new Error('het spelbestand ' + short(t.src) + ' kon niet worden geladen')); return; }
    err('script', e.error || e.message); if (S.state === 'laden' && !S.ready) fail(e.error || new Error(e.message));
  }, true);
  W.addEventListener('unhandledrejection', function (e) { err('belofte', e.reason); });
  D.addEventListener('webglcontextlost', function () { err('grafische kaart', new Error('tekenvlak verloren')); S.lost = true; if (S.state === 'laden') halt(new Error('de grafische kaart heeft het tekenvlak losgelaten (vaak te weinig geheugen)')); }, true);
  // Time with the screen away is not time of the step: a phone in the pocket stops the page, and its first beat afterwards came as if it had been busy all along (PERF-02).
  var hid = 0; D.addEventListener('visibilitychange', function () { var t = now(); S.seen = t; if (D.hidden) { S.away = (S.away || 0) + 1; hid = t || 1; } else if (hid) { var d = t - hid; hid = 0; beat = t; S.awayS = (S.awayS || 0) + d / 1000; if (S.cur && S.cur.t) S.cur.t += d; } });

  // ---- every file: counted, and never waited for without end
  var real = W.fetch && W.fetch.bind(W);
  if (real) W.fetch = function (u, o) {
    var url = u && u.url || String(u); if (/^blob:/.test(url)) return real(u, o);
    if (/^data:/.test(url)) try { // a frame may refuse fetch() of what is in the page already (Claude does): unpack it here
      var at0 = url.indexOf(','), raw = atob(url.slice(at0 + 1)), n = raw.length, bytes = new Uint8Array(n); while (n--) bytes[n] = raw.charCodeAt(n);
      return Promise.resolve(new Response(bytes, { headers: { 'content-type': url.slice(5, at0).split(';')[0] } }));
    } catch (e) { return real(u, o); }
    var key = short(url), f = S.files[key] = S.files[key] || { keer: 0, kB: 0, s: 0, stand: 'wacht' }, at = now();
    var tries = 0, own = o && o.signal, one = function () {
      var c = new AbortController(), last = now(), timer = setInterval(function () { if (now() - last > QUIET && !D.hidden) c.abort(); }, 500), end = function () { clearInterval(timer); f.s = sec(now() - at); };
      if (own) { if (own.aborted) c.abort(); else own.addEventListener('abort', function () { c.abort(); }); }
      f.keer++; f.stand = 'wacht'; var opt = {}; for (var k in o || {}) opt[k] = o[k]; opt.signal = c.signal;
      return real(u, opt).then(function (r) {
        if (!r.ok || !r.body) { f.stand = 'fout ' + r.status; end(); return r; }
        var rd = r.body.getReader(), parts = [], n = 0; f.stand = 'bezig';
        return (function next() { return rd.read().then(function (x) { last = now(); S.seen = last; if (!x.done) { parts.push(x.value); n += x.value.length; f.kB = Math.round(n / 1024); paint(); return next(); } end(); f.stand = 'klaar'; S.big += n; return new Response(new Blob(parts), { status: r.status, statusText: r.statusText, headers: { 'content-type': r.headers.get('content-type') || '' } }); }); })();
      }).catch(function (e) {
        end(); if (own && own.aborted) { f.stand = 'afgebroken'; throw e; }
        if (++tries < 3) { f.stand = 'opnieuw'; err('bestand', new Error(key + ', poging ' + tries + ': ' + (c.signal.aborted ? 'er kwam niets meer binnen' : text(e)))); paint(); return new Promise(function (r) { setTimeout(r, 400 * tries); }).then(one); }
        f.stand = 'mislukt'; throw new Error('het bestand ' + key + ' komt niet binnen, ook niet na drie keer');
      });
    }; return one();
  };

  // ---- the screen
  var css = '#boot{position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:16px;background:#14201e;color:#fff;font:16px/1.45 system-ui,sans-serif}#boot[hidden]{display:none}#boot.thin{background:none;place-items:end center;pointer-events:none}#boot>div{width:min(560px,100%);max-height:calc(100dvh - 24px);overflow:auto;padding:16px 18px;border-radius:12px;background:#1c2b28;pointer-events:auto}#boot h1{margin:0 0 4px;font:700 20px/1.25 system-ui,sans-serif;letter-spacing:0;color:#fff;text-align:left}#boot p{margin:4px 0;color:#d5dcd2;font-size:15px}#boot .w{color:#ffd27a}#boot .bar{height:6px;margin:10px 0;border-radius:3px;background:#ffffff26;overflow:hidden}#boot .bar i{display:block;height:100%;width:100%;transform-origin:left;transform:scaleX(0);background:#ffd27a}#boot .pulse{height:3px;overflow:hidden}#boot .pulse i{display:block;height:100%;width:30%;background:#ffffff80;animation:boot 1.6s linear infinite}@keyframes boot{from{transform:translateX(-100%)}to{transform:translateX(340%)}}#boot.stop .pulse{display:none}#boot button{min-height:46px;margin:8px 8px 0 0;padding:8px 14px;border:1px solid #ffffff59;border-radius:8px;background:#26302d;color:#fff;font:600 15px/1.2 system-ui,sans-serif}#boot button.first{background:#ffd27a;color:#14201e;border-color:#ffd27a}#boot textarea{width:100%;height:30vh;margin-top:8px;font:12px ui-monospace,monospace}@media(prefers-reduced-motion:reduce){#boot .pulse i{animation:none;width:100%}}';
  var box, ui = {}, el = function (t, c, p) { var e = D.createElement(t); if (c) e.className = c; (p || box).append(e); return e; };
  function make() {
    if (box || !D.body) return; var st = D.createElement('style'); st.textContent = css; D.head.append(st);
    var o = ui.all = D.createElement('div'); o.id = 'boot'; o.setAttribute('role', 'status'); box = D.createElement('div'); o.append(box); D.body.append(o);
    ui.h = el('h1'); ui.p = el('p'); ui.b = el('i', '', el('div', 'bar')); el('i', '', el('div', 'pulse')); ui.t = el('p'); ui.w = el('p', 'w'); ui.a = el('div'); ui.a.hidden = true;
    var b = function (t, f, c) { var e = el('button', c, ui.a); e.type = 'button'; e.textContent = t; e.onclick = function () { f(e); }; return e; };
    b('Opnieuw proberen', function () { W.dispatchEvent(new Event('boot:again')); location.reload(); }, 'first'); b('Kopieer technische informatie', function (e) { copy(report(), e); }); ui.s = b('Bewaar voor Claude', function (e) { keep('diagnose', report(), e); });
  }
  function paint() {
    make(); if (!box) return; var c = S.cur, wait = Object.keys(S.files).filter(function (k) { var s = S.files[k].stand; return s === 'wacht' || s === 'bezig' || s === 'opnieuw'; });
    ui.all.hidden = S.state === 'klaar' && !S.shown; ui.all.classList.toggle('thin', !!S.thin && S.state === 'laden'); ui.all.classList.toggle('stop', S.state !== 'laden');
    ui.h.textContent = S.state === 'mislukt' ? 'Het laden is gestopt' : S.title || 'Feh Lu We laadt'; ui.p.textContent = S.state === 'mislukt' ? 'Reden: ' + S.why + '.' : c ? c.naam : 'Pagina openen';
    ui.b.style.transform = 'scaleX(' + Math.min(1, S.part || 0) + ')';
    ui.t.textContent = sec(now() - t0).toFixed(0) + ' seconden bezig' + (S.state === 'mislukt' ? ', bij: ' + (c ? c.naam : 'openen') : '') + (S.big ? ', ' + (S.big / 1048576).toFixed(1).replace('.', ',') + ' MB binnen' : '') + (wait.length ? ', nog ' + wait.length + ' bestand' + (wait.length > 1 ? 'en' : '') : '');
    ui.w.textContent = S.state === 'laden' && S.slow ? 'Dit duurt langer dan normaal. Je kunt wachten, het opnieuw proberen, of de technische informatie delen.' : S.state === 'mislukt' ? 'Er is niets kapot aan je spel. Probeer het opnieuw; lukt het weer niet, deel dan de technische informatie.' : '';
    ui.a.hidden = !(S.slow || S.state === 'mislukt');
  }
  function close(ok, why) { var c = S.cur; if (c && c.s === undefined) { c.s = sec(now() - c.t); c.goed = ok; if (why) c.reden = why; delete c.t; } }
  function step(name, limit, part) { close(true); if (S.state !== 'laden') { S.state = 'laden'; } S.slow = false; S.cur = { naam: name, op: sec(now() - t0), t: now(), max: (limit || 30) * 1000 * SCALE }; S.steps.push(S.cur); if (S.steps.length > 120) S.steps.splice(20, 1); if (part !== undefined) S.part = part; S.seen = now(); paint(); }
  function done() { close(true); S.state = 'klaar'; S.slow = false; paint(); }
  function fail(e) { if (S.state === 'mislukt') return; S.why = text(e).replace(/\.$/, ''); err('gestopt', e); close(false, S.why); S.state = 'mislukt'; S.thin = false; paint(); keep('diagnose', report()); }
  function halt(e) { var q = S.stop; S.stop = []; if (q.length) q.forEach(function (f) { f(e); }); else fail(e); }
  function guard(work) { return new Promise(function (ok, no) { S.stop.push(no); var out = function () { S.stop = S.stop.filter(function (f) { return f !== no; }); }; Promise.resolve(work).then(function (v) { out(); ok(v); }, function (e) { out(); no(e); }); }); }
  // the beat: how long nothing could happen at all (the page was busy), and whether the step is still getting somewhere
  var beat = now(); setInterval(function () {
    var t = now(), gap = t - beat; beat = t; if (D.hidden) { S.seen = t; return; } if (gap > 1500 && S.blocks.length < 40) S.blocks.push({ s: sec(gap), bij: S.cur ? S.cur.naam : '' });
    if (gap > 1500) S.seen = t; // it was working, only not listening
    if (S.state !== 'laden') return; var still = t - S.seen, c = S.cur; if (c && still > c.max && !S.slow) { S.slow = true; err('traag', new Error('al ' + sec(t - c.t) + ' s bij deze stap')); keep('diagnose', report()); } if (c && still > 3 * c.max) halt(new Error('deze stap kwam niet verder: ' + c.naam.toLowerCase())); paint();
  }, 250);

  // ---- what you can pass on
  function report() {
    var gl = {}, m = performance.memory; try { var cv = D.getElementById('game'), g = cv && cv.getContext('webgl2'); if (g) { var x = g.getExtension('WEBGL_debug_renderer_info'); gl = { kaart: x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?', kwijt: g.isContextLost(), textuur: g.getParameter(g.MAX_TEXTURE_SIZE) }; } } catch (e) { gl = { fout: text(e) }; }
    var c = S.cur; return { soort: 'diagnose', datum: new Date().toISOString(), stand: S.state, reden: S.why, seconden: sec(now() - t0), nu: c ? { stap: c.naam, seconden: c.s !== undefined ? c.s : sec(now() - c.t) } : null, plek: location.protocol === 'file:' || location.protocol === 'content:' ? 'los bestand' : /claudeusercontent|claude\.ai/.test(location.hostname) ? 'Claude' : location.protocol, kader: W.top !== W, toestel: { browser: navigator.userAgent, scherm: [innerWidth, innerHeight, devicePixelRatio], draaiing: screen.orientation && screen.orientation.type, geheugenGB: navigator.deviceMemory, kernen: navigator.hardwareConcurrency, heapMB: m && Math.round(m.usedJSHeapSize / 1048576), heapMaxMB: m && Math.round(m.jsHeapSizeLimit / 1048576), verbinding: navigator.connection && navigator.connection.effectiveType, online: navigator.onLine }, gl: gl, info: S.info, stappen: S.steps.map(function (s) { return { naam: s.naam, op: s.op, s: s.s, goed: s.goed, reden: s.reden }; }), bestanden: S.files, fouten: S.errors, bezet: S.blocks, weg: S.away || 0, wegS: Math.round(S.awayS || 0) };
  }
  function copy(o, b) {
    var s = typeof o === 'string' ? o : JSON.stringify(o), say = function (t) { if (b) { var w = b.dataset.t = b.dataset.t || b.textContent; b.textContent = t; setTimeout(function () { b.textContent = w; }, 3000); } }, hand = function () { var a = ui.x || (ui.x = el('textarea', '', b && b.closest('#boot') ? box : b ? b.parentElement : box)); a.value = s; a.readOnly = true; a.focus(); a.select(); try { if (D.execCommand('copy')) return say('Gekopieerd'); } catch (e) { /* by hand */ } say('Kopieer de tekst hieronder'); };
    try { navigator.clipboard.writeText(s).then(function () { say('Gekopieerd'); }, hand); } catch (e) { hand(); }
  }
  /** The page's own storage, where Claude can read it. Resolves with true when it is really there: written, and read back. */
  var opened; function base() { return opened || (opened = !W.claude || !W.claude.use ? Promise.resolve(null) : Promise.race([W.claude.use('db'), new Promise(function (r) { setTimeout(function () { r(null); }, 15000); })]).catch(function () { return null; }).then(function (d) { if (!d) opened = null; return d; })); }
  function keep(where, o, b, id) {
    if (b) { b.disabled = true; b.textContent = 'Bewaren…'; } id = id || 'm' + Date.now();
    return base().then(function (db) { if (!db) throw new Error('geen opslag op deze pagina'); var r = db.doc(where + '/' + id), limit = function (p) { return Promise.race([p, new Promise(function (_, n) { setTimeout(function () { n(new Error('de opslag antwoordt niet')); }, 12000); })]); }; return limit(r.set({ json: JSON.stringify(o) })).then(function () { return limit(r.get()); }).then(function (s) { if (!s.exists) throw new Error('niet teruggevonden'); }); })
      .then(function () { S.info.bewaard = id; if (b) b.textContent = 'Bewaard, Claude kan het lezen'; return true; }, function (e) { S.info.nietBewaard = text(e); if (b) { b.disabled = false; b.textContent = 'Bewaren lukt hier niet: gebruik Kopieer'; } return false; });
  }
  /** What was kept earlier under that name; null when there is nothing or no storage. */
  function look(where, id) { return base().then(function (db) { return db ? Promise.race([db.doc(where + '/' + id).get(), new Promise(function (r) { setTimeout(r, 12000); })]) : null; }).then(function (s) { var d = s && s.exists && s.data(); return d && d.json ? JSON.parse(d.json) : null; }).catch(function () { return null; }); }
  W.__boot = { look: look, beat: function () { S.seen = now(); }, step: step, done: done, fail: fail, guard: guard, report: report, copy: copy, keep: keep, state: S, thin: function (v) { S.thin = v; paint(); }, title: function (t) { S.title = t; paint(); }, ready: function () { S.ready = true; close(true); }, info: function (o) { for (var k in o) S.info[k] = o[k]; } };
  step('Spelbestanden ophalen', 40, 0); if (!D.body) D.addEventListener('DOMContentLoaded', paint);
})();
