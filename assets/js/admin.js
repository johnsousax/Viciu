(function () {
  const V = window.Viciu, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)], esc = V.esc;
  const DEMO = { email: 'admin@viciu.com', senha: 'viciu2026' };
  const COVERS = ['1738305', '1738287', '1738268', '1738309', '1738296', '1738277', '1738297', '1738302', '1738306', '1738261', '1738298', '1738301', '1738270', '1738276'];
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2400); }
  const dt = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  /* login (somente demonstração; sem servidor) */
  const logged = () => sessionStorage.getItem('viciu_admin') === '1';
  function enter() { $('#login').hidden = true; $('#login').style.display = 'none'; $('#app').hidden = false; show('dash'); }
  if (logged()) enter();
  $('#fill').onclick = () => { $('#lform').email.value = DEMO.email; $('#lform').senha.value = DEMO.senha; };
  $('#lform').onsubmit = (e) => {
    e.preventDefault(); const f = e.target;
    if (f.email.value.trim().toLowerCase() === DEMO.email && f.senha.value === DEMO.senha) { sessionStorage.setItem('viciu_admin', '1'); enter(); }
    else $('#lerr').textContent = 'E-mail ou senha incorretos.';
  };
  $('#logout').onclick = () => { sessionStorage.removeItem('viciu_admin'); stopCam(); location.reload(); };

  /* navegação */
  const TITLES = { dash: 'Visão geral', eventos: 'Eventos', vendas: 'Vendas', portaria: 'Portaria', aniversarios: 'Aniversários', config: 'Configurações' };
  let cur = 'dash';
  $$('#snav button').forEach((b) => (b.onclick = () => { show(b.dataset.v); $('#side').classList.remove('on'); }));
  $('#menu').onclick = () => $('#side').classList.add('on');
  $('#side').addEventListener('click', (e) => { if (e.target.id === 'side') $('#side').classList.remove('on'); });
  function show(v) {
    if (cur === 'portaria' && v !== 'portaria') stopCam();
    cur = v; $$('#snav button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
    $('#vtitle').textContent = TITLES[v]; ({ dash, eventos, vendas, portaria, aniversarios, config })[v]();
    scrollTo(0, 0);
  }
  const paid = () => V.orders().filter((o) => o.status === 'pago');
  const tickets = (os) => os.reduce((s, o) => s + o.ingressos.length, 0);

  /* visão geral */
  function dash() {
    const os = paid(), fat = os.reduce((s, o) => s + o.total, 0), tk = tickets(os);
    const used = os.reduce((s, o) => s + o.ingressos.filter((t) => t.usadoEm).length, 0);
    const evs = V.events();
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6 + i); return d; });
    const perDay = days.map((d) => os.filter((o) => { const c = new Date(o.criadoEm); return c >= d && c < new Date(d.getTime() + 864e5); }).reduce((s, o) => s + o.total, 0));
    const mx = Math.max(1, ...perDay);
    $('#view').innerHTML = `<div class="kpis">
      <div class="kpi hl"><small>Faturamento</small><b>${V.fmt(fat)}</b><span>${os.length} pedidos pagos</span></div>
      <div class="kpi"><small>Ingressos vendidos</small><b>${tk}</b><span>em ${evs.length} eventos</span></div>
      <div class="kpi"><small>Entradas na portaria</small><b>${used}</b><span>${tk ? Math.round((used / tk) * 100) : 0}% dos vendidos</span></div>
      <div class="kpi"><small>Ticket médio</small><b>${V.fmt(os.length ? fat / os.length : 0)}</b><span>por pedido</span></div></div>
      <div class="grid2">
        <div class="card"><h3>Vendas dos últimos 7 dias</h3><div class="chart">${perDay.map((v, i) => `<div><b>${v ? 'R$' + Math.round(v) : ''}</b><i style="height:0" data-h="${(v / mx) * 100}%"></i><small>${days[i].toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small></div>`).join('')}</div></div>
        <div class="card"><h3>Ocupação por evento</h3><div class="bars">${evs.map((ev) => { const cap = ev.tipos.reduce((s, t) => s + Number(t.qtd), 0), s = V.sold(ev.id); return `<div class="bar"><small><b>${esc(ev.nome)}</b><span>${s}/${cap}</span></small><div><i style="width:0" data-w="${cap ? Math.min(100, (s / cap) * 100) : 0}%"></i></div></div>`; }).join('')}</div></div>
      </div>
      <div class="card" style="margin-top:14px"><h3>Últimas vendas <button class="btn ghost sm" data-go="vendas">Ver todas</button></h3>${orderTable(V.orders().slice(0, 6))}</div>`;
    requestAnimationFrame(() => { $$('[data-h]').forEach((e) => (e.style.height = e.dataset.h)); $$('[data-w]').forEach((e) => (e.style.width = e.dataset.w)); });
    $$('[data-go]').forEach((b) => (b.onclick = () => show(b.dataset.go)));
    bindOrders();
  }
  function orderTable(os) {
    if (!os.length) return '<div class="empty">Nenhuma venda ainda.</div>';
    return `<div class="tscroll"><table class="tbl"><thead><tr><th>Pedido</th><th>Cliente</th><th>Evento</th><th>Ingressos</th><th>Total</th><th>Status</th><th>Data</th></tr></thead><tbody>${os.map((o) => {
      const ev = V.getEvent(o.evento); const sp = o.status === 'pago' ? 'ok' : o.status === 'pendente' ? 'wa' : 'no';
      return `<tr data-o="${esc(o.id)}" style="cursor:pointer"><td><code>${esc(o.id)}</code></td><td>${esc(o.nome)}<br><small class="mute">${esc(o.whats)}</small></td><td>${esc(ev ? ev.nome : '—')}</td><td>${o.itens.map((i) => `${i.qtd}× ${esc(i.nome)}`).join('<br>')}</td><td><b>${V.fmt(o.total)}</b></td><td><span class="pill ${sp}">${esc(o.status)}</span></td><td class="mute">${dt(o.criadoEm)}</td></tr>`;
    }).join('')}</tbody></table></div>`;
  }
  function bindOrders() { $$('[data-o]').forEach((r) => (r.onclick = () => orderModal(r.dataset.o))); }
  function orderModal(id) {
    const o = V.orders().find((x) => x.id === id); if (!o) return; const ev = V.getEvent(o.evento);
    modal(`<h3>Pedido ${esc(o.id)}</h3>
      <p><b>${esc(o.nome)}</b> · ${esc(o.email)} · ${esc(o.whats)}</p><p class="mute" style="margin-bottom:14px">${esc(ev ? ev.nome : '')} · ${dt(o.criadoEm)} · ${V.fmt(o.total)}</p>
      <table class="tbl"><thead><tr><th>Código</th><th>Tipo</th><th>Entrada</th></tr></thead><tbody>${o.ingressos.map((t) => `<tr><td><code>${esc(t.codigo)}</code></td><td>${esc(t.tipoNome)}</td><td>${t.usadoEm ? '<span class="pill ok">' + dt(t.usadoEm) + '</span>' : '<span class="pill gr">não usado</span>'}</td></tr>`).join('') || '<tr><td colspan="3" class="mute">Sem ingressos (pagamento pendente)</td></tr>'}</tbody></table>
      <div class="mact">${o.status === 'pendente' ? '<button class="btn cream" data-a="pagar">Marcar como pago</button>' : ''}${o.status !== 'cancelado' ? '<button class="btn ghost" data-a="cancelar">Cancelar pedido</button>' : ''}<button class="btn red" data-close>Fechar</button></div>`);
    $$('[data-a]', $('#modal')).forEach((b) => (b.onclick = () => {
      const l = V.orders(), x = l.find((y) => y.id === id);
      if (b.dataset.a === 'pagar') { x.status = 'pago'; if (!x.ingressos.length) x.ingressos = x.itens.flatMap((i) => Array.from({ length: i.qtd }, () => ({ codigo: V.code('VCU'), tipo: i.tipo, tipoNome: i.nome, usadoEm: null }))); }
      else if (confirm('Cancelar este pedido? Os ingressos deixam de valer na portaria.')) x.status = 'cancelado'; else return;
      V.saveOrders(l); closeModal(); show(cur); toast('Pedido atualizado');
    }));
  }

  /* eventos */
  function eventos() {
    const evs = V.events().sort((a, b) => a.data.localeCompare(b.data));
    $('#view').innerHTML = `<div class="tools"><span class="mute">${evs.length} evento(s). O que estiver publicado aparece no site na hora.</span><button class="btn red" id="newEv">+ Novo evento</button></div>
      <div class="evl">${evs.map((ev) => { const cap = ev.tipos.reduce((s, t) => s + Number(t.qtd), 0), s = V.sold(ev.id), fat = V.orders().filter((o) => o.evento === ev.id && o.status === 'pago').reduce((a, o) => a + o.total, 0);
        return `<div class="evr"><img src="${V.IMG + esc(ev.capa)}" alt=""><div><h4>${esc(ev.nome)}</h4><p>${esc(V.dateLabel(ev.data))} · ${esc(ev.hora)} · ${esc(ev.lineup)}</p>
          <p>${s} de ${cap} vendidos · ${V.fmt(fat)} · ${ev.publicado ? '<span class="pill ok">publicado</span>' : '<span class="pill gr">rascunho</span>'}</p><div class="prog"><i style="width:${cap ? Math.min(100, (s / cap) * 100) : 0}%"></i></div></div>
          <div class="act"><button class="btn ghost sm" data-ed="${esc(ev.id)}">Editar</button><button class="btn ghost sm" data-pub="${esc(ev.id)}">${ev.publicado ? 'Despublicar' : 'Publicar'}</button><button class="btn ghost sm" data-del="${esc(ev.id)}">Excluir</button></div></div>`; }).join('') || '<div class="empty">Nenhum evento. Crie o primeiro.</div>'}</div>`;
    $('#newEv').onclick = () => evModal();
    $$('[data-ed]').forEach((b) => (b.onclick = () => evModal(b.dataset.ed)));
    $$('[data-pub]').forEach((b) => (b.onclick = () => { const l = V.events(), e = l.find((x) => x.id === b.dataset.pub); e.publicado = !e.publicado; V.saveEvents(l); eventos(); toast(e.publicado ? 'Evento publicado no site' : 'Evento tirado do site'); }));
    $$('[data-del]').forEach((b) => (b.onclick = () => { if (V.sold(b.dataset.del) && !confirm('Este evento já tem vendas. Excluir mesmo assim?')) return; if (!confirm('Excluir o evento?')) return; V.saveEvents(V.events().filter((x) => x.id !== b.dataset.del)); eventos(); toast('Evento excluído'); }));
  }
  function evModal(id) {
    const ev = id ? V.getEvent(id) : { id: '', nome: '', data: new Date().toISOString().slice(0, 10), hora: '21:00', lineup: '', desc: '', capa: COVERS[0] + '.webp', publicado: true, tipos: [{ id: 'p1', nome: 'Pista · 1º lote', preco: 30, qtd: 150 }] };
    let tipos = JSON.parse(JSON.stringify(ev.tipos)), capa = ev.capa;
    modal(`<h3>${id ? 'Editar evento' : 'Novo evento'}</h3><form id="ef" class="mgrid">
      <label class="fld full"><span>Nome da noite</span><input name="nome" required maxlength="50" value="${esc(ev.nome)}"></label>
      <label class="fld"><span>Data</span><input name="data" type="date" required value="${esc(ev.data)}"></label>
      <label class="fld"><span>Horário</span><input name="hora" type="time" required value="${esc(ev.hora)}"></label>
      <label class="fld full"><span>Line-up</span><input name="lineup" maxlength="80" value="${esc(ev.lineup)}" placeholder="DJ 1 · DJ 2"></label>
      <label class="fld full"><span>Descrição curta</span><input name="desc" maxlength="120" value="${esc(ev.desc)}"></label>
      <div class="fld full"><span>Capa</span><div class="covers">${COVERS.map((c) => `<button type="button" data-c="${c}.webp" class="${capa === c + '.webp' ? 'on' : ''}"><img src="${V.IMG + c}.webp" alt=""></button>`).join('')}</div></div>
      <div class="fld full"><span>Ingressos (nome · preço · quantidade)</span><div id="tps"></div><button type="button" class="btn ghost sm" id="addT">+ Tipo de ingresso</button></div>
      <label class="sw full"><input type="checkbox" name="publicado" ${ev.publicado ? 'checked' : ''}> Publicar no site</label>
      <div class="mact full"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn red">Salvar evento</button></div></form>`);
    const drawT = () => { $('#tps').innerHTML = tipos.map((t, i) => `<div class="trow"><input data-i="${i}" data-k="nome" value="${esc(t.nome)}" placeholder="Pista · 1º lote" required><input data-i="${i}" data-k="preco" type="number" min="0" step="0.01" value="${t.preco}" required><input data-i="${i}" data-k="qtd" type="number" min="1" value="${t.qtd}" required><button type="button" data-rm="${i}" aria-label="Remover">✕</button></div>`).join('');
      $$('#tps input').forEach((inp) => (inp.oninput = () => { const t = tipos[inp.dataset.i]; t[inp.dataset.k] = inp.dataset.k === 'nome' ? inp.value : Number(inp.value); }));
      $$('[data-rm]').forEach((b) => (b.onclick = () => { if (tipos.length > 1) { tipos.splice(b.dataset.rm, 1); drawT(); } })); };
    drawT();
    $('#addT').onclick = () => { tipos.push({ id: 't' + Date.now().toString(36), nome: '', preco: 0, qtd: 100 }); drawT(); };
    $$('[data-c]').forEach((b) => (b.onclick = () => { capa = b.dataset.c; $$('[data-c]').forEach((x) => x.classList.toggle('on', x === b)); }));
    $('#ef').onsubmit = (e) => {
      e.preventDefault(); const f = e.target;
      const data = { nome: f.nome.value.trim(), data: f.data.value, hora: f.hora.value, lineup: f.lineup.value.trim(), desc: f.desc.value.trim(), capa, publicado: f.publicado.checked, tipos };
      const l = V.events();
      if (id) Object.assign(l.find((x) => x.id === id), data);
      else l.push({ id: data.nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36).slice(-4), ...data });
      V.saveEvents(l); closeModal(); eventos(); toast('Evento salvo');
    };
  }

  /* vendas */
  function vendas() {
    const evs = V.events();
    $('#view').innerHTML = `<div class="tools"><input id="q" placeholder="Buscar nome, e-mail, pedido ou código"><select id="fe"><option value="">Todos os eventos</option>${evs.map((e) => `<option value="${esc(e.id)}">${esc(e.nome)}</option>`).join('')}</select>
      <select id="fs"><option value="">Todos os status</option><option>pago</option><option>pendente</option><option>cancelado</option></select><button class="btn ghost" id="csv">Baixar planilha (CSV)</button></div><div class="card" id="otb"></div>`;
    const filt = () => { const q = $('#q').value.trim().toLowerCase(), e = $('#fe').value, s = $('#fs').value;
      return V.orders().filter((o) => (!e || o.evento === e) && (!s || o.status === s) && (!q || [o.id, o.nome, o.email, o.whats, ...o.ingressos.map((t) => t.codigo)].join(' ').toLowerCase().includes(q))); };
    const draw = () => { const l = filt(); $('#otb').innerHTML = `<h3>${l.length} pedido(s) · ${V.fmt(l.filter((o) => o.status === 'pago').reduce((s, o) => s + o.total, 0))} pagos</h3>` + orderTable(l); bindOrders(); };
    ['q', 'fe', 'fs'].forEach((i) => ($('#' + i).oninput = draw)); draw();
    $('#csv').onclick = () => {
      const rows = [['Pedido', 'Cliente', 'E-mail', 'WhatsApp', 'Evento', 'Itens', 'Total', 'Status', 'Data']].concat(filt().map((o) => [o.id, o.nome, o.email, o.whats, (V.getEvent(o.evento) || {}).nome || '', o.itens.map((i) => i.qtd + 'x ' + i.nome).join(' | '), o.total.toFixed(2).replace('.', ','), o.status, dt(o.criadoEm)]));
      const csv = '\ufeff' + rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'vendas-viciu.csv'; a.click();
    };
  }

  /* portaria */
  let cam = null;
  function stopCam() { if (cam) { cam.stop().catch(() => {}); cam = null; } }
  function portaria() {
    const evs = V.events().sort((a, b) => a.data.localeCompare(b.data)); const sel = sessionStorage.getItem('viciu_port') || (V.upcoming()[0] || evs[0] || {}).id;
    $('#view').innerHTML = `<div class="tools"><select id="pe">${evs.map((e) => `<option value="${esc(e.id)}" ${e.id === sel ? 'selected' : ''}>${esc(e.nome)} · ${esc(V.dateLabel(e.data, { day: '2-digit', month: '2-digit' }))}</option>`).join('')}</select></div>
      <div class="port"><div class="card"><h3>Ler QR Code</h3><div id="reader"><div>Toque em <b>Abrir câmera</b> para ler o QR Code do ingresso.</div></div>
        <div class="mact" style="justify-content:flex-start"><button class="btn red" id="camB">Abrir câmera</button></div>
        <div class="manual"><input id="mc" placeholder="Ou digite o código: VCU-XXXXXX" maxlength="12"><button class="btn cream" id="mcB">Validar</button></div>
        <div class="res" id="res"></div></div>
        <div class="card"><div class="cnt3" id="cnt"></div><h3>Últimas entradas</h3><div id="last"></div>
        <p class="hint">Para testar: copie um destes códigos e valide.</p><div class="codes" id="codes"></div></div></div>`;
    const ev = () => $('#pe').value;
    $('#pe').onchange = () => { sessionStorage.setItem('viciu_port', ev()); side(); };
    const side = () => {
      const os = V.orders().filter((o) => o.evento === ev() && o.status === 'pago'), all = os.flatMap((o) => o.ingressos.map((t) => ({ ...t, nome: o.nome })));
      const used = all.filter((t) => t.usadoEm).sort((a, b) => b.usadoEm.localeCompare(a.usadoEm));
      $('#cnt').innerHTML = `<div><b>${all.length}</b><small>vendidos</small></div><div><b style="color:var(--ok)">${used.length}</b><small>entraram</small></div><div><b>${all.length - used.length}</b><small>faltam</small></div>`;
      $('#last').innerHTML = used.length ? `<table class="tbl"><tbody>${used.slice(0, 6).map((t) => `<tr><td>${esc(t.nome)}<br><small class="mute">${esc(t.tipoNome)}</small></td><td><code>${esc(t.codigo)}</code></td><td class="mute">${new Date(t.usadoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Ninguém entrou ainda.</div>';
      $('#codes').innerHTML = all.filter((t) => !t.usadoEm).slice(0, 6).map((t) => `<button data-code="${esc(t.codigo)}">${esc(t.codigo)}</button>`).join('');
      $$('[data-code]').forEach((b) => (b.onclick = () => { $('#mc').value = b.dataset.code; check(b.dataset.code); }));
    };
    let lastC = '', lastT = 0;
    const check = (c) => {
      if (c === lastC && Date.now() - lastT < 3000) return; lastC = c; lastT = Date.now();
      const r = V.checkin(c, ev()), el = $('#res');
      el.className = 'res on ' + (r.ok ? 'ok' : 'no');
      el.innerHTML = `<b>${r.ok ? '✓ ' : '✕ '}${esc(r.msg)}</b>${r.order ? `<p style="margin-top:8px">${esc(r.order.nome)} · ${esc(r.ticket.tipoNome)}</p>` : ''}<p class="mute"><code>${esc(String(c).toUpperCase())}</code></p>`;
      if (navigator.vibrate) navigator.vibrate(r.ok ? 80 : [60, 60, 60]);
      side();
    };
    $('#mcB').onclick = () => $('#mc').value.trim() && check($('#mc').value);
    $('#mc').onkeydown = (e) => { if (e.key === 'Enter') $('#mcB').click(); };
    $('#camB').onclick = () => {
      if (cam) { stopCam(); $('#camB').textContent = 'Abrir câmera'; return; }
      if (!window.Html5Qrcode) { toast('Leitor carregando, tente de novo'); return; }
      $('#reader').innerHTML = ''; cam = new Html5Qrcode('reader');
      cam.start({ facingMode: 'environment' }, { fps: 10, qrbox: 220 }, (txt) => check(txt)).then(() => ($('#camB').textContent = 'Fechar câmera'))
        .catch(() => { cam = null; $('#reader').innerHTML = '<div>Não foi possível abrir a câmera. Permita o acesso ou use o código manual.</div>'; });
    };
    side();
  }

  /* aniversários */
  function aniversarios() {
    const l = V.bdays().sort((a, b) => a.data.localeCompare(b.data));
    $('#view').innerHTML = `<div class="card"><h3>${l.length} lista(s) de aniversário</h3>${l.length ? `<div class="tscroll"><table class="tbl"><thead><tr><th>Aniversariante</th><th>Data</th><th>Convidados</th><th>Pedido em</th><th></th></tr></thead><tbody>${l.map((b) => `<tr><td><b>${esc(b.nome)}</b><br><small class="mute">${esc(b.whats)}</small></td><td>${esc(V.dateLabel(b.data, { weekday: 'short', day: '2-digit', month: '2-digit' }))}</td><td>${b.convidados}</td><td class="mute">${dt(b.criadoEm)}</td><td><a class="btn ghost sm" target="_blank" rel="noopener" href="https://wa.me/55${esc(b.whats.replace(/\D/g, ''))}?text=${encodeURIComponent('Oi, ' + b.nome.split(' ')[0] + '! Aqui é do Viciu. Recebemos sua lista de aniversário 🎉')}">Chamar no WhatsApp</a></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Nenhuma lista recebida.</div>'}</div>`;
  }

  /* configurações */
  function config() {
    $('#view').innerHTML = `<div class="grid2"><div class="card"><h3>Sobre este painel</h3><p class="mute" style="margin-bottom:10px">Versão de teste, sem banco de dados. Eventos, vendas e entradas ficam salvos só neste navegador. Para usar com o público, ligamos um banco de dados e o Pix real.</p>
      <p class="mute">Acesso de teste: <code>${DEMO.email}</code> / <code>${DEMO.senha}</code></p></div>
      <div class="card"><h3>Dados de teste</h3><p class="mute" style="margin-bottom:16px">Apaga o que foi feito no teste e volta aos eventos e vendas de exemplo.</p><button class="btn red" id="rst">Restaurar dados de teste</button></div></div>`;
    $('#rst').onclick = () => { if (confirm('Apagar tudo e restaurar os dados de exemplo?')) { V.reset(); toast('Dados restaurados'); show('dash'); } };
  }

  /* modal */
  function modal(h) { $('#modal').innerHTML = h; $('#ov').classList.add('on'); $$('[data-close]', $('#modal')).forEach((b) => (b.onclick = closeModal)); }
  function closeModal() { $('#ov').classList.remove('on'); }
  $('#ov').addEventListener('click', (e) => { if (e.target.id === 'ov') closeModal(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
})();
