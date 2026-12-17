/* Viciu · camada de dados de teste (sem banco: tudo fica no navegador, em localStorage) */
(function () {
  const K = { ev: 'viciu_eventos_v1', or: 'viciu_pedidos_v1', bd: 'viciu_aniversarios_v1', mine: 'viciu_meus_v1' };
  const IMG = '/assets/img/';

  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function nextDow(dow, weeks) {
    const d = new Date(); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + ((dow - d.getDay() + 7) % 7) + 7 * (weeks || 0));
    return d;
  }
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(20261216);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const code = (p) => p + '-' + Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

  function read(k, f) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; } catch (e) { return f; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function seedEvents() {
    return [
      { id: 'american-panda', nome: 'American Panda', data: ymd(nextDow(5, 0)), hora: '21:00', lineup: 'DJ Rafael · DJ Rhyan Parker',
        desc: 'Sexta de pista cheia, com o panda no comando da cabine.', capa: '1738305.webp', publicado: true,
        tipos: [ { id: 'p1', nome: 'Pista · 1º lote', preco: 30, qtd: 150 }, { id: 'p2', nome: 'Pista · 2º lote', preco: 40, qtd: 150 }, { id: 'vip', nome: 'Área VIP', preco: 80, qtd: 40 } ] },
      { id: 'black-in-the-house', nome: 'Black in the House', data: ymd(nextDow(6, 0)), hora: '21:00', lineup: 'Ytan · Pittelli · Padox',
        desc: 'Sábado de black music, do começo ao fim da noite.', capa: '1738287.webp', publicado: true,
        tipos: [ { id: 'p1', nome: 'Pista · 1º lote', preco: 35, qtd: 150 }, { id: 'p2', nome: 'Pista · 2º lote', preco: 45, qtd: 150 }, { id: 'vip', nome: 'Área VIP', preco: 90, qtd: 40 } ] },
      { id: 'ciclo-vicioso', nome: 'Ciclo Vicioso', data: ymd(nextDow(6, 1)), hora: '21:00', lineup: 'DJs residentes',
        desc: 'A noite que dá nome ao neon da casa.', capa: '1738268.webp', publicado: true,
        tipos: [ { id: 'p1', nome: 'Pista · 1º lote', preco: 30, qtd: 200 }, { id: 'vip', nome: 'Área VIP', preco: 80, qtd: 40 } ] }
    ];
  }

  function seedOrders(evs) {
    const nomes = ['Ana Clara', 'Bruno Lima', 'Camila Rocha', 'Diego Souza', 'Eduarda Melo', 'Felipe Costa', 'Gabriela Nunes', 'Henrique Alves', 'Isabela Santos',
      'João Pedro', 'Larissa Ferreira', 'Lucas Martins', 'Mariana Dias', 'Matheus Araújo', 'Natália Gomes', 'Pedro Henrique', 'Rafaela Lopes', 'Thiago Ribeiro',
      'Vitória Castro', 'Yasmin Carvalho', 'Arthur Moreira', 'Beatriz Pinto', 'Caio Barros', 'Júlia Teixeira'];
    const out = []; const now = Date.now();
    evs.slice(0, 2).forEach((ev, ei) => {
      const n = ei === 0 ? 34 : 22;
      for (let i = 0; i < n; i++) {
        const t = rnd() < 0.7 ? ev.tipos[0] : rnd() < 0.6 ? ev.tipos[1] : ev.tipos[2];
        const qtd = 1 + Math.floor(rnd() * 3);
        const nome = pick(nomes);
        const ingressos = Array.from({ length: qtd }, () => ({ codigo: code('VCU'), tipo: t.id, tipoNome: t.nome, usadoEm: null }));
        out.push({ id: code('PED'), evento: ev.id, nome, email: nome.toLowerCase().split(' ')[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '') + '@email.com',
          whats: '(98) 9' + Math.floor(1000 + rnd() * 8999) + '-' + Math.floor(1000 + rnd() * 8999),
          itens: [{ tipo: t.id, nome: t.nome, preco: t.preco, qtd }], total: t.preco * qtd, status: rnd() < 0.92 ? 'pago' : 'pendente',
          criadoEm: new Date(now - rnd() * 6 * 864e5).toISOString(), ingressos, teste: true });
      }
    });
    return out.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }

  function ensure() {
    if (!read(K.ev, null)) { const e = seedEvents(); write(K.ev, e); write(K.or, seedOrders(e)); write(K.bd, [
      { id: code('ANV'), nome: 'Carla Mendes', whats: '(98) 98123-4567', data: ymd(nextDow(5, 0)), convidados: 12, criadoEm: new Date().toISOString(), teste: true } ]); }
  }
  ensure();

  const V = {
    IMG,
    fmt: (v) => 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    dateLabel(s, opt) { const [y, m, d] = s.split('-').map(Number); const t = new Date(y, m - 1, d).toLocaleDateString('pt-BR', opt || { weekday: 'long', day: '2-digit', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); },
    start(ev) { const [y, m, d] = ev.data.split('-').map(Number); const [h, mi] = (ev.hora || '21:00').split(':').map(Number); return new Date(y, m - 1, d, h, mi); },
    code,
    events: () => read(K.ev, []),
    saveEvents: (l) => write(K.ev, l),
    getEvent: (id) => read(K.ev, []).find((e) => e.id === id),
    upcoming() { const now = Date.now() - 6 * 36e5; return V.events().filter((e) => e.publicado && V.start(e).getTime() > now).sort((a, b) => V.start(a) - V.start(b)); },
    orders: () => read(K.or, []),
    saveOrders: (l) => write(K.or, l),
    addOrder(o) { const l = V.orders(); l.unshift(o); write(K.or, l); const m = read(K.mine, []); m.unshift(o.id); write(K.mine, m); },
    myOrders() { const ids = read(K.mine, []); return V.orders().filter((o) => ids.includes(o.id)); },
    sold(evId, tipoId) { return V.orders().filter((o) => o.evento === evId && o.status !== 'cancelado').reduce((s, o) => s + o.itens.filter((i) => !tipoId || i.tipo === tipoId).reduce((a, i) => a + i.qtd, 0), 0); },
    left(ev, t) { return Math.max(0, t.qtd - V.sold(ev.id, t.id)); },
    findTicket(c) {
      c = String(c || '').trim().toUpperCase();
      for (const o of V.orders()) { const t = o.ingressos.find((x) => x.codigo === c); if (t) return { order: o, ticket: t }; }
      return null;
    },
    checkin(c, evId) {
      const f = V.findTicket(c);
      if (!f) return { ok: false, msg: 'Ingresso não encontrado' };
      if (evId && f.order.evento !== evId) return { ok: false, msg: 'Ingresso de outro evento', ...f };
      if (f.order.status !== 'pago') return { ok: false, msg: 'Pagamento não confirmado', ...f };
      if (f.ticket.usadoEm) return { ok: false, msg: 'Já utilizado às ' + new Date(f.ticket.usadoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), ...f };
      const l = V.orders(); const o = l.find((x) => x.id === f.order.id); const t = o.ingressos.find((x) => x.codigo === f.ticket.codigo);
      t.usadoEm = new Date().toISOString(); write(K.or, l);
      return { ok: true, msg: 'Entrada liberada', order: o, ticket: t };
    },
    bdays: () => read(K.bd, []),
    addBday(b) { const l = V.bdays(); l.unshift(b); write(K.bd, l); },
    saveBdays: (l) => write(K.bd, l),
    reset() { [K.ev, K.or, K.bd, K.mine].forEach((k) => localStorage.removeItem(k)); ensure(); },
    esc: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    qrSvg(text, cell) { try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: cell || 4, margin: 2, scalable: true }); } catch (e) { return ''; } }
  };
  window.Viciu = V;
})();
