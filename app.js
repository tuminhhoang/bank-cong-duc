(() => {
  const { API_URL, GOAL, DEADLINE } = window.BANK_CONFIG;
  const $ = id => document.getElementById(id);
  const fmt = n => n.toLocaleString('vi-VN');
  const day = iso => iso.split('-').reverse().join('/');
  const LOTUS = '<svg viewBox="0 0 92 76" aria-hidden="true"><path d="M46 70C14 72 4 54 2 38c16 0 34 10 44 32C56 48 74 38 90 38c-2 16-12 34-44 32" fill="#b81a56"/><path d="M46 70C22 64 12 44 15 20c17 8 29 26 31 50 2-24 14-42 31-50 3 24-7 44-31 50" fill="#e23a78"/><path d="M46 70C24 52 26 22 46 4c20 18 22 48 0 66" fill="#f76a9b"/></svg>';

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* trình duyệt chặn lưu */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* như trên */ } }
  };
  // Tách danh tính dùng thử khỏi danh tính thật để không lẫn khi đã nối Sheet
  const ME = API_URL ? 'bank.me' : 'bank.demo.me';
  let me = store.get(ME); // {id, name, email}
  let state = null;
  let version = 0;    // bỏ kết quả tải cũ nếu vừa có thay đổi mới
  let pending = null; // biến đang gửi: giữ nguyên mã khi gửi lại để không cộng hai lần
  let undoId = null;

  const uuid = () => {
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
    const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
  };
  const today = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  };

  // Chế độ dùng thử khi chưa có API_URL
  function local(req) {
    const db = store.get('bank.demo') || { members: [], records: [] };
    const email = (req?.email || '').trim().toLowerCase();
    let m = db.members.find(x => x.email === email);
    if (req?.action === 'register') {
      const name = req.name.trim().normalize('NFC');
      const same = db.members.find(x => x.name.toLowerCase() === name.toLowerCase());
      if (!name) throw Error('Xin điền pháp danh.');
      if (m && m !== same) throw Error('Email này đã đăng ký với một pháp danh khác.');
      if (!m && same) throw Error('Pháp danh này đã có người đăng ký.');
      if (!m) db.members.push(m = { id: uuid(), name, email });
    } else if (req) {
      if (!m) throw Error('Email này chưa đăng ký. Xin bấm Đăng ký tham gia trước.');
      if (req.action === 'record') db.records.push({ id: req.id, memberId: m.id, name: m.name, date: req.date });
      if (req.action === 'undo') db.records = db.records.filter(r => r.id !== req.id || r.memberId !== m.id);
    }
    if (req) store.set('bank.demo', db);
    return {
      me: m && { id: m.id, name: m.name },
      state: {
        total: db.records.length,
        recent: db.records.slice(-30).reverse(),
        members: db.members.map(x => {
          const r = db.records.filter(y => y.memberId === x.id).map(y => y.date).sort();
          return { id: x.id, name: x.name, count: r.length, last: r[r.length - 1] || '' };
        })
      }
    };
  }

  async function call(req) {
    if (!API_URL) return local(req);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 40000);
    let out;
    try {
      // text/plain để trình duyệt không gửi preflight mà Apps Script không hỗ trợ
      const res = await fetch(API_URL, req
        ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), signal: ctl.signal }
        : { signal: ctl.signal });
      out = await res.json();
    } catch {
      throw Error('Không kết nối được. Xin kiểm tra mạng rồi thử lại.');
    } finally { clearTimeout(timer); }
    if (!out.ok) throw Error(out.error);
    return out;
  }

  const el = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };

  function memberItem(m, i, n, side) {
    const li = el('li', null, me?.id === m.id ? 'me' : '');
    // cong ra ngoài ở giữa, ôm lấy hào quang
    const arc = Math.sin((i + .5) / n * Math.PI) * 44 - 22;
    li.style.setProperty('--arc', side === 'left' ? -arc : arc);
    const f = el('div', null, 'flower');
    f.innerHTML = LOTUS;
    f.append(el('b', fmt(m.count)));
    const w = el('div', null, 'who');
    w.append(el('strong', m.name), el('small', m.last ? `gần nhất ${day(m.last)}` : 'vừa phát nguyện'));
    li.append(f, w);
    return li;
  }

  function render() {
    // Trình duyệt nhớ một người mà Sheet không có: quên đi và mở lại nút Đăng ký
    if (state && me && !state.members.some(m => m.id === me.id)) {
      $('rName').value = me.name; $('rEmail').value = me.email;
      me = null; pending = null; store.del(ME);
    }
    const name = state?.members.find(m => m.id === me?.id)?.name || me?.name;
    $('hello').hidden = !me;
    if (me) {
      const b = el('button', 'Không phải quý vị?');
      b.onclick = () => { me = null; store.del(ME); pending = null; render(); };
      $('hello').replaceChildren(`Đang ghi cho ${name} `, b);
    }
    $('openRegister').hidden = !!me;
    $('vowName').textContent = name || '…';
    if (!state) return;

    const { members, total, recent } = state;
    $('total').textContent = fmt(total);
    $('goal').textContent = fmt(GOAL);
    $('bar').setAttribute('aria-valuemax', GOAL);
    $('bar').setAttribute('aria-valuenow', Math.min(total, GOAL));
    $('bar').firstElementChild.style.width = Math.min(100, total / GOAL * 100) + '%';
    const left = GOAL - total;
    const days = Math.round((Date.parse(DEADLINE) - Date.parse(today())) / 864e5);
    $('pace').textContent = left <= 0 ? `Đã viên mãn ${fmt(GOAL)} biến. Nam-mô A Di Đà Phật!`
      : days <= 0 ? `Còn ${fmt(left)} biến để viên mãn.`
      : `Còn ${fmt(left)} biến và ${fmt(days)} ngày đến ${day(DEADLINE)}. Cả lớp cần khoảng ${fmt(Math.ceil(left / Math.max(1, days / 7)))} biến mỗi tuần.`;

    for (const [side, rest] of [['left', 0], ['right', 1]]) {
      const list = members.filter((_, i) => i % 2 === rest);
      $(side).replaceChildren(...list.map((m, i) => memberItem(m, i, list.length, side)));
      $(side).classList.toggle('many', list.length > 8);
    }
    $('empty').hidden = members.length > 0;

    $('recent').replaceChildren(...(recent.length ? recent.map(r => {
      const li = el('li');
      li.append(el('span', r.name), el('time', day(r.date)));
      if (me?.id === r.memberId) {
        const b = el('button', 'Xoá');
        b.setAttribute('aria-label', `Xoá biến ngày ${day(r.date)}`);
        b.onclick = () => {
          undoId = r.id;
          $('undoText').textContent = `Biến hoàn thành ngày ${day(r.date)} sẽ được trừ khỏi số của quý vị và tổng chung.`;
          show('dlgUndo');
        };
        li.append(b);
      }
      return li;
    }) : [el('li', 'Chưa có biến nào được ghi.')]));
  }

  async function load() {
    const v = version;
    try {
      const out = await call();
      if (v !== version) return;
      state = out.state;
      $('loadErr').hidden = true;
      render();
    } catch (e) {
      if (v !== version) return;
      $('loadErr').textContent = e.message;
      $('loadErr').hidden = false;
      if (!state) { $('total').textContent = '–'; $('pace').textContent = 'Chưa tải được số biến.'; }
    }
  }

  function show(id) {
    $(id).querySelector('.err').hidden = true;
    $(id).showModal();
  }
  let toastTimer;
  function toast(text) {
    $('toast').textContent = text;
    $('toast').classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('on'), 4500);
  }

  function onSubmit(formId, build, done) {
    const form = $(formId), dlg = form.closest('dialog');
    const btn = form.querySelector('.primary'), err = form.querySelector('.err');
    const label = btn.textContent;
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      if (btn.disabled) return;
      btn.disabled = true; btn.textContent = 'Đang gửi…'; err.hidden = true;
      const req = build();
      version++;
      try {
        const out = await call(req);
        version++;
        state = out.state;
        me = { ...out.me, email: req.email };
        store.set(ME, me);
        $('loadErr').hidden = true;
        render();
        dlg.close();
        toast(done());
      } catch (e) {
        err.textContent = e.message; err.hidden = false;
        if (!state) load();
      } finally { btn.disabled = false; btn.textContent = label; }
    });
  }

  onSubmit('fRegister',
    () => ({ action: 'register', name: $('rName').value, email: $('rEmail').value.trim() }),
    () => `Hoan hỷ đón ${me.name} cùng trì kinh.`);
  onSubmit('fRecord', () => {
    const email = $('cEmail').value.trim(), date = $('cDate').value;
    if (!pending || pending.email !== email || pending.date !== date) pending = { action: 'record', id: uuid(), email, date };
    return pending;
  }, () => { const { date } = pending; pending = null; return `Đã ghi 1 biến ngày ${day(date)} cho ${me.name}. Tổng: ${fmt(state.total)} biến.`; });
  onSubmit('fUndo', () => ({ action: 'undo', id: undoId, email: me.email }), () => 'Đã xoá 1 biến.');

  $('openRegister').onclick = () => show('dlgRegister');
  $('openRecord').onclick = () => {
    $('cDate').max = today();
    $('cDate').value = pending?.date || today();
    $('cEmail').value = pending?.email || me?.email || '';
    show('dlgRecord');
  };
  document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });

  $('demo').hidden = !!API_URL;
  render();
  load();
  setInterval(() => { if (!document.hidden) load(); }, 120000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
})();
