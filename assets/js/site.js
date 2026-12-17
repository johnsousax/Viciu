(function () {
  const V = window.Viciu, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = V.esc;
  const ICO = {
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2400); }

  /* header, menu, cursor */
  const hdr = $('#hdr');
  const onScroll = () => hdr.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  $('#burger').onclick = () => $('#mnav').classList.add('on');
  $('#mnavX').onclick = () => $('#mnav').classList.remove('on');
  $$('#mnav a').forEach((a) => a.addEventListener('click', () => $('#mnav').classList.remove('on')));
  const glow = $('#glow');
  addEventListener('pointermove', (e) => { glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px'; }, { passive: true });

  /* hero slides */
  const slides = $$('#slides img'); let si = 0;
  const dots = $('#dots');
  slides.forEach((_, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', 'Foto ' + (i + 1)); b.onclick = () => go(i); dots.appendChild(b); });
  function go(i) { slides[si].classList.remove('on'); dots.children[si].classList.remove('on'); si = (i + slides.length) % slides.length; slides[si].classList.add('on'); dots.children[si].classList.add('on'); }
  dots.children[0].classList.add('on');
  setInterval(() => go(si + 1), 5200);

  /* status aberto/fechado + horários */
  function status() {
    const d = new Date(), dow = d.getDay(), h = d.getHours();
    const open = (dow === 5 && h >= 20) || (dow === 6) && (h >= 20 || h < 3) || (dow === 6 && h < 3) || (dow === 0 && h < 3);
    const st = $('#status'); st.classList.toggle('open', !!open);
    let tx;
    if (open) tx = 'Aberto agora · até 03h';
    else if (dow === 5) tx = 'Abre hoje às 20h';
    else if (dow === 6) tx = 'Abre hoje às 20h';
    else if (dow === 4) tx = 'Abre amanhã às 20h';
    else tx = 'Abre sexta às 20h';
    $('#statusTx').textContent = tx;
    const days = [['Segunda', 1], ['Terça', 2], ['Quarta', 3], ['Quinta', 4], ['Sexta', 5], ['Sábado', 6], ['Domingo', 0]];
    $('#hours').innerHTML = days.map(([n, i]) => `<div class="${i === dow ? 'on' : ''}"><span>${n}</span><span>${i === 5 || i === 6 ? '20h – 03h' : 'Fechado'}</span></div>`).join('');
  }
  status(); setInterval(status, 60000);

  /* marquee */
  const words = ['Ciclo Vicioso', 'Sexta & Sábado', '20h às 03h', 'São Luís', 'Bar com tema próprio'];
  const m = words.map((w) => `<span>${w}</span>`).join('');
  $('#marq').innerHTML = m + m + m + m;

  /* próxima noite + contagem */
  function countdown() {
    const ev = V.upcoming()[0]; const box = $('#nextBox');
    if (!ev) { box.style.display = 'none'; return; }
    box.style.display = '';
    $('#nextName').textContent = ev.nome;
    let ms = V.start(ev) - Date.now();
    if (ms <= 0) { $('#count').innerHTML = '<span style="min-width:auto;padding:8px 14px;color:#fff;font-weight:700">Rolando agora</span>'; return; }
    const D = Math.floor(ms / 864e5), H = Math.floor(ms / 36e5) % 24, M = Math.floor(ms / 6e4) % 60, S = Math.floor(ms / 1e3) % 60;
    $('#count').innerHTML = [[D, 'dias'], [H, 'horas'], [M, 'min'], [S, 'seg']].map(([v, l]) => `<span><b>${String(v).padStart(2, '0')}</b>${l}</span>`).join('');
  }
  countdown(); setInterval(countdown, 1000);

  /* eventos */
  function minPrice(ev) { const p = ev.tipos.filter((t) => V.left(ev, t) > 0).map((t) => t.preco); return p.length ? Math.min(...p) : null; }
  function renderEvents() {
    const evs = V.upcoming(); const el = $('#events');
    if (!evs.length) { el.innerHTML = '<div class="empty">A agenda da semana sai em breve. Fique de olho no nosso Instagram.</div>'; return; }
    el.innerHTML = evs.map((ev, i) => {
      const [y, mo, d] = ev.data.split('-'); const mp = minPrice(ev);
      const mes = new Date(y, mo - 1, d).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
      const dia = new Date(y, mo - 1, d).toLocaleDateString('pt-BR', { weekday: 'long' }).split('-')[0];
      return `<article class="ev rv d${i % 3}" data-id="${esc(ev.id)}">
        <div class="ev-img"><img src="${V.IMG + esc(ev.capa)}" alt="${esc(ev.nome)}" loading="lazy"></div>
        <div class="ev-date"><b>${d}</b><small>${esc(mes)}</small></div>
        <span class="ev-tag">${esc(dia)} · ${esc(ev.hora)}</span>
        <div class="ev-body"><h3>${esc(ev.nome)}</h3><div class="lu">${esc(ev.lineup)}</div>
          <div class="ev-foot"><div>${mp == null ? '<b>Esgotado</b>' : `<small>a partir de</small><b>${V.fmt(mp)}</b>`}</div>
          <button class="btn btn-red" data-buy="${esc(ev.id)}" ${mp == null ? 'disabled style="opacity:.4"' : ''}>Comprar ${ICO.arrow}</button></div></div>
      </article>`;
    }).join('');
    $$('[data-buy]', el).forEach((b) => (b.onclick = () => openBuy(b.dataset.buy)));
    $$('.ev', el).forEach(tilt); observe();
  }
  function tilt(card) {
    if (!matchMedia('(hover:hover)').matches) return;
    card.addEventListener('pointermove', (e) => { const r = card.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; card.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`; });
    card.addEventListener('pointerleave', () => (card.style.transform = ''));
  }
  renderEvents();

  /* compra */
  const ov = $('#buy'), sheet = $('#sheet'); var st = null;
  function openBuy(id) {
    const ev = V.getEvent(id); if (!ev) return;
    st = { ev, step: 1, cart: {}, form: {}, order: null };
    ov.classList.add('on'); document.body.style.overflow = 'hidden'; draw();
  }
  function closeBuy() { ov.classList.remove('on'); document.body.style.overflow = ''; clearInterval(st && st.timer); st = null; renderEvents(); updateMine(); }
  ov.addEventListener('click', (e) => { if (e.target === ov) closeBuy(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && st) closeBuy(); });
  const total = () => st.ev.tipos.reduce((s, t) => s + (st.cart[t.id] || 0) * t.preco, 0);
  const count = () => Object.values(st.cart).reduce((a, b) => a + b, 0);
  function top(sub) {
    return `<div class="sh-top"><img src="${V.IMG + esc(st.ev.capa)}" alt=""><button class="x" data-x aria-label="Fechar">✕</button>
      <small>${esc(V.dateLabel(st.ev.data))} · ${esc(st.ev.hora)}</small><h3>${esc(sub || st.ev.nome)}</h3></div>
      <div class="sh-b"><div class="steps">${[1, 2, 3, 4].map((i) => `<i class="${i <= st.step ? 'on' : ''}"></i>`).join('')}</div>`;
  }
  function draw() {
    const ev = st.ev; let h = '';
    if (st.step === 1) {
      h = top() + `<p style="color:var(--mute);font-size:14px;margin-bottom:14px">${esc(ev.lineup)}</p>` +
        ev.tipos.map((t) => { const l = V.left(ev, t), q = st.cart[t.id] || 0;
          return `<div class="tk ${q ? 'has' : ''} ${l ? '' : 'off'}"><div><b>${esc(t.nome)}</b><div class="pr">${V.fmt(t.preco)}</div><small>${l ? (l <= 20 ? `Últimos ${l}` : 'Disponível') : 'Esgotado'}</small></div>
          ${l ? `<div class="qty"><button data-m="${esc(t.id)}" aria-label="Menos">−</button><span>${q}</span><button data-p="${esc(t.id)}" aria-label="Mais">+</button></div>` : ''}</div>`; }).join('') +
        `<div class="sum"><span>${count()} ingresso(s)</span><b>${V.fmt(total())}</b></div>
         <button class="btn btn-red" data-next ${count() ? '' : 'disabled'}>Continuar ${ICO.arrow}</button></div>`;
    } else if (st.step === 2) {
      const f = st.form;
      h = top('Seus dados') + `<form id="df" class="form">
        <label class="fld"><span>Nome completo</span><input name="nome" required maxlength="60" value="${esc(f.nome || '')}"></label>
        <label class="fld"><span>E-mail</span><input name="email" type="email" required maxlength="80" value="${esc(f.email || '')}"></label>
        <label class="fld"><span>WhatsApp</span><input name="whats" required inputmode="tel" maxlength="16" placeholder="(98) 9 0000-0000" value="${esc(f.whats || '')}"></label>
        <label class="chk"><input type="checkbox" required ${f.maior ? 'checked' : ''} name="maior"> Tenho 18 anos ou mais e vou apresentar documento com foto na entrada.</label>
        <div class="sum" style="margin-top:0"><span>Total</span><b>${V.fmt(total())}</b></div>
        <button class="btn btn-red" type="submit">Ir para o pagamento ${ICO.arrow}</button>
        <button class="btn" type="button" data-back style="margin-top:4px">Voltar</button></form></div>`;
    } else if (st.step === 3) {
      const pix = '00020126580014BR.GOV.BCB.PIX0136viciu-demonstracao-pix52040000530398654' + String(total().toFixed(2)).length + total().toFixed(2) + '5802BR5905VICIU6009SAO LUIS62070503' + st.order.id.slice(-3) + '6304DEMO';
      h = top('Pagamento Pix') + `<div class="pix"><div class="qr">${V.qrSvg(pix, 4)}</div>
        <b style="font-size:26px">${V.fmt(st.order.total)}</b><div class="timer">Pague em até <b id="tm">10:00</b></div>
        <div class="copy"><input readonly value="${esc(pix)}"><button data-copy>Copiar</button></div>
        <div class="demo">Modo demonstração: nenhum pagamento real é feito. Toque abaixo para simular o Pix aprovado.</div>
        <button class="btn btn-red" data-pay>Simular pagamento aprovado</button></div></div>`;
    } else {
      const o = st.order;
      h = top('Ingressos garantidos') + `<div class="success"><div class="big">${ICO.check}</div><h4>Tudo certo, ${esc(o.nome.split(' ')[0])}!</h4>
        <p>Pedido ${esc(o.id)} · enviamos uma cópia para ${esc(o.email)}.<br>Mostre o QR Code na entrada.</p></div>` + tickets(o) +
        `<button class="btn btn-cream" data-print>Salvar / imprimir</button><button class="btn" data-x style="margin-top:6px">Fechar</button></div>`;
    }
    sheet.innerHTML = h; bind();
  }
  function tickets(o) {
    const ev = V.getEvent(o.evento) || { nome: 'Evento', data: '', hora: '' };
    return o.ingressos.map((t) => `<div class="ticket"><div class="th"><b>${esc(ev.nome)}</b><span>${ev.data ? esc(V.dateLabel(ev.data, { day: '2-digit', month: 'short' })) : ''} · ${esc(ev.hora)}</span></div>
      <div class="tb"><div class="q">${V.qrSvg(t.codigo, 4)}</div><div><small>Ingresso</small><strong>${esc(t.tipoNome)}</strong><small>Titular</small><strong>${esc(o.nome)}</strong><span class="cd">${esc(t.codigo)}</span></div></div>
      ${t.usadoEm ? '<span class="used">UTILIZADO</span>' : ''}</div>`).join('');
  }
  function bind() {
    $$('[data-x]', sheet).forEach((b) => (b.onclick = closeBuy));
    $$('[data-p]', sheet).forEach((b) => (b.onclick = () => { const t = st.ev.tipos.find((x) => x.id === b.dataset.p); const q = st.cart[t.id] || 0; if (q < Math.min(10, V.left(st.ev, t))) { st.cart[t.id] = q + 1; draw(); } else toast('Limite para este ingresso'); }));
    $$('[data-m]', sheet).forEach((b) => (b.onclick = () => { const q = st.cart[b.dataset.m] || 0; if (q) { st.cart[b.dataset.m] = q - 1; draw(); } }));
    const n = $('[data-next]', sheet); if (n) n.onclick = () => { st.step = 2; draw(); };
    const bk = $('[data-back]', sheet); if (bk) bk.onclick = () => { st.step = 1; draw(); };
    const df = $('#df', sheet);
    if (df) {
      const w = df.elements.whats; w.addEventListener('input', () => (w.value = maskPhone(w.value)));
      df.onsubmit = (e) => {
        e.preventDefault(); const fd = new FormData(df);
        st.form = { nome: fd.get('nome').trim(), email: fd.get('email').trim(), whats: fd.get('whats').trim(), maior: true };
        if (st.form.whats.replace(/\D/g, '').length < 10) { toast('Confira o WhatsApp'); return; }
        const itens = st.ev.tipos.filter((t) => st.cart[t.id]).map((t) => ({ tipo: t.id, nome: t.nome, preco: t.preco, qtd: st.cart[t.id] }));
        st.order = { id: V.code('PED'), evento: st.ev.id, ...st.form, itens, total: total(), status: 'pendente', criadoEm: new Date().toISOString(), ingressos: [] };
        delete st.order.maior;
        st.step = 3; draw(); startTimer();
      };
    }
    const cp = $('[data-copy]', sheet); if (cp) cp.onclick = () => { const i = cp.previousElementSibling; i.select(); (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.resolve(document.execCommand('copy'))).then(() => toast('Código Pix copiado')); };
    const pay = $('[data-pay]', sheet);
    if (pay) pay.onclick = () => {
      pay.textContent = 'Confirmando pagamento…'; pay.disabled = true;
      setTimeout(() => {
        const o = st.order; o.status = 'pago'; o.pagoEm = new Date().toISOString();
        o.ingressos = o.itens.flatMap((i) => Array.from({ length: i.qtd }, () => ({ codigo: V.code('VCU'), tipo: i.tipo, tipoNome: i.nome, usadoEm: null })));
        V.addOrder(o); clearInterval(st.timer); st.step = 4; draw(); confetti();
      }, 1300);
    };
    const pr = $('[data-print]', sheet); if (pr) pr.onclick = () => printTickets(st.order);
  }
  function startTimer() { let s = 600; clearInterval(st.timer); st.timer = setInterval(() => { s--; const t = $('#tm'); if (t) t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s <= 0) { clearInterval(st.timer); toast('Tempo esgotado. Tente de novo.'); closeBuy(); } }, 1000); }
  function maskPhone(v) { v = v.replace(/\D/g, '').slice(0, 11); if (v.length > 6) return `(${v.slice(0, 2)}) ${v.slice(2, 7)}-${v.slice(7)}`; if (v.length > 2) return `(${v.slice(0, 2)}) ${v.slice(2)}`; return v; }
  function printTickets(o) {
    const w = open('', '_blank'); if (!w) { toast('Permita pop-ups para imprimir'); return; }
    w.document.write(`<html><head><title>Ingressos ${esc(o.id)}</title><link rel="stylesheet" href="/assets/css/style.css"><style>body{background:#fff;padding:24px}.ticket{max-width:460px;margin:0 auto 16px;border:1px solid #ddd}.ticket::before,.ticket::after{background:#fff}</style></head><body>${tickets(o)}<script>setTimeout(()=>print(),400)<\/script></body></html>`);
    w.document.close();
  }
  function confetti() {
    const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;z-index:95;pointer-events:none'; document.body.appendChild(c);
    const x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
    const P = Array.from({ length: 140 }, () => ({ x: innerWidth / 2, y: innerHeight * 0.45, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 16 - 4, s: 4 + Math.random() * 6, r: Math.random() * 6, c: ['#E3141C', '#F4ECE2', '#ff5a5f', '#ffffff'][Math.floor(Math.random() * 4)] }));
    let f = 0; (function loop() { x.clearRect(0, 0, c.width, c.height); P.forEach((p) => { p.vy += 0.45; p.x += p.vx; p.y += p.vy; p.r += 0.1; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }); if (++f < 120) requestAnimationFrame(loop); else c.remove(); })();
  }

  /* meus ingressos */
  function updateMine() { const n = V.myOrders().reduce((s, o) => s + o.ingressos.length, 0); const i = $('#mineN'); i.textContent = n; i.classList.toggle('on', n > 0); }
  updateMine();
  $('#mineBtn').onclick = () => {
    const os = V.myOrders();
    sheet.innerHTML = `<div class="sh-top" style="height:110px;background:var(--red)"><button class="x" data-x aria-label="Fechar">✕</button><h3>Meus ingressos</h3></div><div class="sh-b">` +
      (os.length ? os.map(tickets).join('') : '<p style="color:var(--mute);padding:20px 0">Você ainda não comprou ingressos neste aparelho.</p>') + '<button class="btn" data-x>Fechar</button></div>';
    st = { step: 0, ev: {} }; ov.classList.add('on'); document.body.style.overflow = 'hidden';
    $$('[data-x]', sheet).forEach((b) => (b.onclick = closeBuy));
  };

  /* aniversário */
  const bf = $('#bdayForm');
  bf.elements.whats.addEventListener('input', (e) => (e.target.value = maskPhone(e.target.value)));
  const today = new Date(); bf.elements.data.min = today.toISOString().slice(0, 10);
  bf.onsubmit = (e) => {
    e.preventDefault(); const fd = new FormData(bf);
    const b = { id: V.code('ANV'), nome: fd.get('nome').trim(), whats: fd.get('whats').trim(), data: fd.get('data'), convidados: Number(fd.get('convidados')), criadoEm: new Date().toISOString() };
    if (b.whats.replace(/\D/g, '').length < 10) { toast('Confira o WhatsApp'); return; }
    V.addBday(b);
    const ok = $('#bdayOk'); ok.innerHTML = `🎉 Lista recebida, ${esc(b.nome.split(' ')[0])}! A equipe do Viciu vai chamar você no WhatsApp ${esc(b.whats)} para combinar a comemoração do dia ${esc(V.dateLabel(b.data, { day: '2-digit', month: '2-digit' }))}.`;
    ok.classList.add('on'); bf.reset(); confetti();
  };

  /* galeria + lightbox */
  const G = ['1738299', '1738309', '1738270', '1738292', '1738296', '1738262', '1738302', '1738266', '1738297', '1738273', '1738306', '1738263', '1738277', '1738291', '1738282', '1738276', '1738272', '1738280', '1738293', '1738279', '1738307', '1738283', '1738271', '1738290'];
  const lb = $('#lb'), lbi = $('img', lb); let gi = 0;
  /* carrossel 2 em 2 */
  const pages = []; for (let i = 0; i < G.length; i += 2) pages.push(G.slice(i, i + 2));
  const car = $('#car'), view = $('#carView'), bar = $('#carBar'), strip = $('#strip');
  view.innerHTML = pages.map((p, pi) => `<div class="page${pi === 0 ? ' on' : ''}">${p.map((g, k) => `<button class="sl" data-g="${pi * 2 + k}" aria-label="Ampliar foto"><img src="${V.IMG + g}.webp" alt="Noite no Viciu" draggable="false" ${pi > 1 ? 'loading="lazy"' : ''}><span class="sl-n">${String(pi * 2 + k + 1).padStart(2, '0')}</span></button>`).join('')}</div>`).join('');
  strip.innerHTML = G.map((g, i) => `<button data-t="${i}" aria-label="Ver foto ${i + 1}"><img src="${V.IMG + g}.webp" alt="" loading="lazy" draggable="false"></button>`).join('');
  $('#carTot').textContent = String(pages.length).padStart(2, '0');
  let cp = 0, moved = false;
  function goCar(n, dir) {
    n = (n + pages.length) % pages.length; if (n === cp) return;
    view.classList.toggle('rev', (dir || (n > cp ? 1 : -1)) < 0);
    const old = view.children[cp]; old.classList.remove('on'); old.classList.add('out'); setTimeout(() => old.classList.remove('out'), 1200);
    cp = n; view.children[cp].classList.add('on'); syncCar();
  }
  function syncCar() {
    $('#carNum').textContent = String(cp + 1).padStart(2, '0');
    $$('button', strip).forEach((b, i) => b.classList.toggle('on', Math.floor(i / 2) === cp));
    const t = strip.children[cp * 2]; if (t) strip.scrollTo({ left: t.offsetLeft - strip.clientWidth / 2 + t.offsetWidth, behavior: 'smooth' });
    bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
  }
  bar.addEventListener('animationend', () => { if (lb.classList.contains('on')) { syncCar(); return; } goCar(cp + 1, 1); });
  $$('[data-cd]', car).forEach((b) => (b.onclick = () => goCar(cp + Number(b.dataset.cd), Number(b.dataset.cd))));
  $$('[data-t]', strip).forEach((b) => (b.onclick = () => goCar(Math.floor(b.dataset.t / 2))));
  car.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') car.classList.add('paused'); });
  car.addEventListener('pointerleave', () => car.classList.remove('paused'));
  new IntersectionObserver((es) => es.forEach((e) => car.classList.toggle('off', !e.isIntersecting)), { threshold: 0.25 }).observe(car);
  let px = null;
  view.addEventListener('pointerdown', (e) => { px = e.clientX; moved = false; });
  view.addEventListener('pointermove', (e) => { if (px != null && Math.abs(e.clientX - px) > 10) moved = true; });
  view.addEventListener('pointerup', (e) => { if (px == null) return; const dx = e.clientX - px; px = null; if (Math.abs(dx) > 45) goCar(cp + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); });
  view.addEventListener('pointercancel', () => (px = null));
  addEventListener('keydown', (e) => { if (lb.classList.contains('on') || car.classList.contains('off')) return; if (e.key === 'ArrowRight') goCar(cp + 1, 1); if (e.key === 'ArrowLeft') goCar(cp - 1, -1); });
  syncCar();
  function lbShow(i) { gi = (i + G.length) % G.length; lbi.src = V.IMG + G[gi] + '.webp'; lbi.style.animation = 'none'; void lbi.offsetWidth; lbi.style.animation = ''; $('.cnt', lb).textContent = `${gi + 1} / ${G.length}`; }
  $$('[data-g]').forEach((b) => (b.onclick = () => { if (moved) { moved = false; return; } lbShow(+b.dataset.g); lb.classList.add('on'); }));
  lb.addEventListener('click', (e) => { const a = e.target.dataset.lb; if (a === 'x' || e.target === lb) lb.classList.remove('on'); else if (a) lbShow(gi + Number(a)); });
  addEventListener('keydown', (e) => { if (!lb.classList.contains('on')) return; if (e.key === 'Escape') lb.classList.remove('on'); if (e.key === 'ArrowRight') lbShow(gi + 1); if (e.key === 'ArrowLeft') lbShow(gi - 1); });
  let tx0 = null; lb.addEventListener('touchstart', (e) => (tx0 = e.touches[0].clientX), { passive: true });
  lb.addEventListener('touchend', (e) => { if (tx0 == null) return; const dx = e.changedTouches[0].clientX - tx0; if (Math.abs(dx) > 50) lbShow(gi + (dx < 0 ? 1 : -1)); tx0 = null; });

  /* reveal */
  var io;
  function observe() {
    io = io || new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    $$('.rv:not(.in)').forEach((el) => io.observe(el));
  }
  observe();
  addEventListener('storage', () => { renderEvents(); updateMine(); });
})();
