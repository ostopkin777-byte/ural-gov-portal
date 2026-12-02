// Все страницы SPA
const Pages = {
  // ---------- ВХОД ----------
  async login() {
    UI.hideTopbar(); UI.bgImg('01_novosti.jpg');
    UI.app().innerHTML = `
      <div class="auth-card card">
        <h1 class="neon-title">🏛️ Правительство Уральск Онлайн</h1>
        <p class="small-text">Вход в систему</p>
        <form id="loginForm">
          <label>Логин</label>
          <input name="username" required class="input" autocomplete="username">
          <label>Пароль</label>
          <input name="password" type="password" required class="input" autocomplete="current-password">
          <button class="btn btn-primary btn-block" type="submit">Войти</button>
        </form>
        <p class="small-text center">Нет аккаунта? <a href="#/register">Подать заявку на регистрацию</a></p>
      </div>`;
    document.getElementById('loginForm').onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      try {
        await Auth.login(f.get('username'), f.get('password'));
        location.hash = '#/dashboard';
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // ---------- РЕГИСТРАЦИЯ ----------
  async register() {
    UI.hideTopbar(); UI.bgImg('06_zayavleniya.jpg');
    UI.app().innerHTML = `
      <div class="auth-card card">
        <h1 class="neon-title">📝 Заявка на регистрацию</h1>
        <p class="small-text">Аккаунт будет создан после одобрения администратором</p>
        <form id="regForm">
          <label>Логин</label><input name="username" required class="input" minlength="3">
          <label>Email</label><input name="email" type="email" required class="input">
          <label>Пароль</label><input name="password" type="password" required class="input" minlength="6">
          <label>Отдел (желательно)</label><input name="department" class="input">
          <button class="btn btn-primary btn-block" type="submit">Отправить заявку</button>
        </form>
        <p class="small-text center"><a href="#/login">← Назад ко входу</a></p>
      </div>`;
    document.getElementById('regForm').onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      try {
        await Auth.register(Object.fromEntries(f));
        UI.toast('Заявка отправлена. Ждите одобрения администратора.', 'success');
        setTimeout(() => location.hash = '#/login', 1500);
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // ---------- ГЛАВНАЯ ----------
  async dashboard(user) {
    UI.topbar(user); UI.bgImg('04_plany.jpg');
    const info = RoleUtils.info(user);
    const news = await API.get('news', 'select=*&order=pinned.desc,created_at.desc&limit=5');
    const votes = await API.get('votes', "status=eq.active&select=*&order=created_at.desc&limit=100");
    const myVotes = votes.filter(v => (v.options || []).some(o => (o.votes || []).includes(user.id)));
    const meetings = await API.get('meetings', "status=eq.scheduled&select=*&order=datetime.asc&limit=100");
    const myMeetings = meetings.filter(m => (m.attendees || []).includes(user.id));
    const myReports = await API.get('reports', `user_id=eq.${user.id}&select=status&limit=200`);
    const pendingCount = myReports.filter(r => r.status === 'pending').length;
    UI.app().innerHTML = `
      <div class="welcome card">
        <h1 class="neon-title">Добро пожаловать, ${UI.esc(user.username)}!</h1>
        ${UI.roleBadge(user)}
        <p class="small-text">Отдел: ${UI.esc(user.department || '—')} · Все должности: ${RoleUtils.names(user).map(UI.esc.bind(UI)).join(', ') || '—'}</p>
      </div>
      <div class="stats-grid">
        <div class="stat card"><div class="stat-num">${myVotes.length}</div><div>активных голосований с вашим участием</div></div>
        <div class="stat card"><div class="stat-num">${myMeetings.length}</div><div>собраний, куда вы записаны</div></div>
        <div class="stat card"><div class="stat-num">${pendingCount}</div><div>отчётов на проверке</div></div>
      </div>
      <div class="two-col">
        <div class="card"><h3>📰 Последние новости</h3>
          ${news.map(n => `<div class="list-row"><a href="#/news/${n.id}">${UI.esc(n.title)}</a> <span class="small-text">${UI.fmtDate(n.created_at)}</span></div>`).join('') || '<p class="small-text">Пока пусто</p>'}
          <p><a class="btn btn-ghost btn-sm" href="#/news">Все новости →</a></p>
        </div>
        <div class="card"><h3>📅 Ближайшие собрания</h3>
          ${meetings.slice(0, 5).map(m => `<div class="list-row">${UI.esc(m.title)} <span class="small-text">${UI.fmtDate(m.datetime)}</span></div>`).join('') || '<p class="small-text">Нет запланированных собраний</p>'}
          <p><a class="btn btn-ghost btn-sm" href="#/meetings">Все собрания →</a></p>
        </div>
      </div>`;
  },

  // ---------- НОВОСТИ ----------
  async news(user) {
    UI.topbar(user); UI.bgImg('01_novosti.jpg');
    const lv = RoleUtils.highestLevel(user);
    const items = await API.get('news', 'select=*&order=pinned.desc,created_at.desc&limit=100');
    UI.app().innerHTML = `
      <div class="page-head"><h1 class="neon-title">📰 Новости</h1>
        ${lv <= 3 ? '<a class="btn btn-primary" href="#/news/new">+ Опубликовать новость</a>' : ''}</div>
      <div id="newsList">${items.map(n => `
        <div class="card news-item ${n.pinned ? 'pinned' : ''}">
          <div class="news-meta">${n.pinned ? '📌 Закреплено · ' : ''}${UI.esc(n.author_name || '—')} · ${UI.fmtDate(n.created_at)} · 👁 ${n.views || 0}</div>
          <h3><a href="#/news/${n.id}">${UI.esc(n.title)}</a></h3>
          <p>${UI.esc((n.content || '').slice(0, 200))}${(n.content || '').length > 200 ? '…' : ''}</p>
        </div>`).join('') || '<p class="small-text">Новостей пока нет.</p>'}</div>`;
  },

  async newsView(user, id) {
    UI.topbar(user); UI.bgImg('01_novosti.jpg');
    const rows = await API.get('news', `id=eq.${id}&select=*`);
    if (!rows.length) { UI.toast('Новость не найдена', 'error'); return location.hash = '#/news'; }
    const n = rows[0];
    await API.patch('news', `id=eq.${id}`, { views: (n.views || 0) + 1 });
    UI.app().innerHTML = `
      <div class="card"><a href="#/news">← Назад к новостям</a>
        <h1 class="neon-title">${UI.esc(n.title)}</h1>
        <div class="news-meta">${UI.esc(n.author_name || '—')} · ${UI.fmtDate(n.created_at)}</div>
        <div class="news-content">${UI.esc(n.content)}</div></div>`;
  },

  async newsForm(user) {
    UI.topbar(user); UI.bgImg('01_novosti.jpg');
    UI.app().innerHTML = `
      <div class="auth-card card"><h1 class="neon-title">Новая новость</h1>
      <form id="newsForm">
        <label>Заголовок</label><input name="title" required class="input">
        <label>Текст</label><textarea name="content" required class="input" rows="6"></textarea>
        <label>Категория</label>
        <select name="category" class="input">
          <option value="general">Общая</option><option value="official">Официальная</option>
          <option value="department">Ведомственная</option><option value="urgent">Срочная</option>
        </select>
        <label><input type="checkbox" name="pinned"> Закрепить</label>
        <button class="btn btn-primary btn-block" type="submit">Опубликовать</button>
      </form></div>`;
    document.getElementById('newsForm').onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      try {
        await API.post('news', [{
          title: f.get('title'), content: f.get('content'), category: f.get('category'),
          pinned: !!f.get('pinned'), author: user.id, author_name: user.username
        }]);
        UI.toast('Новость опубликована', 'success'); location.hash = '#/news';
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // ---------- ГОЛОСОВАНИЯ ----------
  async votes(user) {
    UI.topbar(user); UI.bgImg('04_plany.jpg');
    const lv = RoleUtils.highestLevel(user);
    const items = await API.get('votes', 'select=*&order=created_at.desc&limit=100');
    UI.app().innerHTML = `
      <div class="page-head"><h1 class="neon-title">🗳️ Голосования</h1>
        ${lv <= 6 ? '<a class="btn btn-primary" href="#/votes/new">+ Создать голосование</a>' : ''}</div>
      ${items.map(v => this.voteCard(v, user)).join('') || '<p class="small-text">Активных голосований нет.</p>'}`;
    for (const v of items) this.bindVoteHandlers(v, user);
  },

  voteCard(v, user) {
    const total = (v.options || []).reduce((s, o) => s + (o.votes || []).length, 0);
    const mine = (v.options || []).findIndex(o => (o.votes || []).includes(user.id));
    const active = v.status === 'active' && (!v.deadline || new Date(v.deadline) > new Date());
    return `
      <div class="card vote-card" data-vote="${v.id}">
        <div class="news-meta">${UI.esc(v.created_by_name || '—')} · ${UI.fmtDate(v.created_at)} · ${active ? '🟢 активно' : '🔴 завершено'}</div>
        <h3>${UI.esc(v.title)}</h3>
        <p class="small-text">${UI.esc(v.description || '')}</p>
        ${(v.options || []).map((o, i) => {
          const c = (o.votes || []).length;
          const pct = total ? Math.round(c * 100 / total) : 0;
          return `<div class="vote-option ${i === mine ? 'voted' : ''}" data-opt="${i}">
            <span>${UI.esc(o.text)} — <b>${c}</b> (${pct}%)</span>
            <div class="vote-bar"><div style="width:${pct}%"></div></div>
            ${active && mine === -1 ? `<button class="btn btn-sm btn-primary" data-vote-btn="${i}">Голосовать</button>` : ''}
            ${i === mine ? '<span class="voted-mark">✔ Ваш голос</span>' : ''}
          </div>`;
        }).join('')}
      </div>`;
  },

  bindVoteHandlers(v, user) {
    const card = document.querySelector(`[data-vote="${v.id}"]`);
    if (!card) return;
    card.querySelectorAll('[data-vote-btn]').forEach(btn => {
      btn.onclick = async () => {
        try {
          const rows = await API.get('votes', `id=eq.${v.id}&select=*`);
          const fresh = rows[0];
          const idx = parseInt(btn.dataset.voteBtn);
          const already = (fresh.options || []).some(o => (o.votes || []).includes(user.id));
          if (already && !fresh.allow_multiple_votes) throw new Error('Вы уже голосовали');
          fresh.options[idx].votes = fresh.options[idx].votes || [];
          if (fresh.options[idx].votes.includes(user.id)) throw new Error('Вы уже выбрали этот вариант');
          if (!fresh.allow_multiple_votes) fresh.options.forEach(o => { o.votes = (o.votes || []).filter(x => x !== user.id); });
          fresh.options[idx].votes.push(user.id);
          await API.patch('votes', `id=eq.${v.id}`, { options: fresh.options });
          UI.toast('Голос учтён', 'success');
          Pages.votes(user);
        } catch (err) { UI.toast(err.message, 'error'); }
      };
    });
  },

  async voteForm(user) {
    UI.topbar(user); UI.bgImg('04_plany.jpg');
    UI.app().innerHTML = `
      <div class="auth-card card"><h1 class="neon-title">Новое голосование</h1>
      <form id="voteForm">
        <label>Вопрос</label><input name="title" required class="input">
        <label>Описание</label><textarea name="description" class="input" rows="3"></textarea>
        <label>Варианты (по одному в строке)</label>
        <textarea name="options" required class="input" rows="4" placeholder="За&#10;Против&#10;Воздержался"></textarea>
        <label><input type="checkbox" name="multi"> Можно голосовать за несколько вариантов</label>
        <label>Дедлайн (необязательно)</label><input name="deadline" type="datetime-local" class="input">
        <button class="btn btn-primary btn-block" type="submit">Создать</button>
      </form></div>`;
    document.getElementById('voteForm').onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      try {
        const opts = (f.get('options') || '').split('\n').map(s => s.trim()).filter(Boolean)
          .map(text => ({ text, votes: [] }));
        if (opts.length < 2) throw new Error('Нужно минимум 2 варианта');
        await API.post('votes', [{
          title: f.get('title'), description: f.get('description') || '',
          options: opts, created_by: user.id, created_by_name: user.username,
          status: 'active', allow_multiple_votes: !!f.get('multi'),
          deadline: f.get('deadline') ? new Date(f.get('deadline')).toISOString() : null
        }]);
        UI.toast('Голосование создано', 'success'); location.hash = '#/votes';
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // ---------- СОБРАНИЯ ----------
  async meetings(user) {
    UI.topbar(user); UI.bgImg('05_sobraniya.jpg');
    const lv = RoleUtils.highestLevel(user);
    const items = await API.get('meetings', 'select=*&order=datetime.asc&limit=100');
    UI.app().innerHTML = `
      <div class="page-head"><h1 class="neon-title">📅 Собрания</h1>
        ${lv <= 7 ? '<a class="btn btn-primary" href="#/meetings/new">+ Назначить собрание</a>' : ''}</div>
      ${items.map(m => {
        const going = (m.attendees || []).includes(user.id);
        return `<div class="card">
          <div class="news-meta">${UI.esc(m.created_by_name || '—')} · ${m.status === 'scheduled' ? '🟢 запланировано' : '⚪ проведено'}</div>
          <h3>${UI.esc(m.title)}</h3>
          <p>🕐 ${UI.fmtDate(m.datetime)} · 📍 ${UI.esc(m.location || 'Онлайн')}</p>
          <p class="small-text">${UI.esc(m.description || '')}</p>
          <p class="small-text">Участники: ${(m.attendees || []).length}</p>
          ${m.status === 'scheduled' ? `<button class="btn btn-sm ${going ? 'btn-ghost' : 'btn-primary'}" data-meet="${m.id}" data-act="${going ? 'leave' : 'join'}">${going ? 'Отменить запись' : 'Записаться'}</button>` : ''}
        </div>`;
      }).join('') || '<p class="small-text">Собраний нет.</p>'}`;
    document.querySelectorAll('[data-meet]').forEach(btn => {
      btn.onclick = async () => {
        try {
          const rows = await API.get('meetings', `id=eq.${btn.dataset.meet}&select=*`);
          const m = rows[0];
          m.attendees = m.attendees || [];
          if (btn.dataset.act === 'join') { if (!m.attendees.includes(user.id)) m.attendees.push(user.id); }
          else m.attendees = m.attendees.filter(x => x !== user.id);
          await API.patch('meetings', `id=eq.${m.id}`, { attendees: m.attendees });
          UI.toast(btn.dataset.act === 'join' ? 'Вы записаны на собрание' : 'Запись отменена', 'success');
          this.meetings(user);
        } catch (err) { UI.toast(err.message, 'error'); }
      };
    });
  },

  async meetingForm(user) {
    UI.topbar(user); UI.bgImg('05_sobraniya.jpg');
    UI.app().innerHTML = `
      <div class="auth-card card"><h1 class="neon-title">Новое собрание</h1>
      <form id="meetForm">
        <label>Тема</label><input name="title" required class="input">
        <label>Описание</label><textarea name="description" class="input" rows="3"></textarea>
        <label>Дата и время</label><input name="datetime" type="datetime-local" required class="input">
        <label>Место</label><input name="location" class="input" value="Онлайн">
        <button class="btn btn-primary btn-block" type="submit">Назначить</button>
      </form></div>`;
    document.getElementById('meetForm').onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      try {
        await API.post('meetings', [{
          title: f.get('title'), description: f.get('description') || '',
          datetime: new Date(f.get('datetime')).toISOString(),
          location: f.get('location') || 'Онлайн',
          created_by: user.id, created_by_name: user.username, status: 'scheduled'
        }]);
        UI.toast('Собрание назначено', 'success'); location.hash = '#/meetings';
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // ---------- ТЕСТЫ ----------
  async tests(user) {
    UI.topbar(user); UI.bgImg('02_ekzameny.jpg');
    const items = await API.get('tests', 'select=*&order=created_at.desc&limit=100');
    const attempts = await API.get('test_attempts', `user_id=eq.${user.id}&select=test_id,score_percent,passed&limit=200`);
    UI.app().innerHTML = `
      <div class="page-head"><h1 class="neon-title">🎓 Аттестация</h1></div>
      ${items.map(t => {
        const best = attempts.filter(a => a.test_id === t.id).sort((a, b) => b.score_percent - a.score_percent)[0];
        return `<div class="card">
          <h3>${UI.esc(t.title)}${t.is_mandatory ? ' <span class="tag-red">Обязательный</span>' : ''}</h3>
          <p class="small-text">${UI.esc(t.description || '')}</p>
          <p class="small-text">Вопросов: ${(t.questions || []).length} · Проходной балл: ${t.passing_score}% · Лимит: ${t.time_limit_minutes} мин</p>
          ${best ? `<p>Ваш результат: <b style="color:${best.passed ? '#0f0' : '#f55'}">${best.score_percent}% ${best.passed ? '✔ сдано' : '✘ не сдано'}</b></p>` : '<p class="small-text">Вы ещё не проходили</p>'}
          <button class="btn btn-primary btn-sm" data-test="${t.id}">Пройти тест</button>
        </div>`;
      }).join('') || '<p class="small-text">Тестов пока нет.</p>'}`;
    document.querySelectorAll('[data-test]').forEach(b => b.onclick = () => this.runTest(user, b.dataset.test));
  },

  async runTest(user, testId) {
    const trows = await API.get('tests', `id=eq.${testId}&select=*`);
    if (!trows.length) return;
    const t = trows[0];
    const ids = (t.questions || []).map(q => `id=in.(${(t.questions || []).join(',')})`);
    let qs = [];
    if (t.questions && t.questions.length) {
      qs = await API.get('questions', `id=in.(${t.questions.map(q => `"${q}"`).join(',')})`);
    }
    qs.sort((a, b) => (t.questions || []).indexOf(a.id) - (t.questions || []).indexOf(b.id));
    UI.app().innerHTML = `
      <div class="card"><a href="#/tests">← К списку тестов</a>
        <h1 class="neon-title">${UI.esc(t.title)}</h1>
        <form id="testForm">
          ${qs.map((q, qi) => `
            <div class="question">
              <p><b>${qi + 1}. ${UI.esc(q.text)}</b></p>
              ${q.options.map((o, oi) => `<label class="radio"><input type="radio" name="q${qi}" value="${oi}" required> ${UI.esc(o)}</label>`).join('')}
            </div>`).join('')}
          <button class="btn btn-primary btn-block" type="submit">Завершить тест</button>
        </form></div>`;
    document.getElementById('testForm').onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      let correct = 0;
      const answers = qs.map((q, qi) => {
        const sel = parseInt(f.get('q' + qi));
        if (sel === q.correct_answer_index) correct++;
        return { question: q.id, answer: sel, correct: sel === q.correct_answer_index };
      });
      const score = qs.length ? Math.round(correct * 100 / qs.length) : 0;
      const passed = score >= (t.passing_score || 70);
      await API.post('test_attempts', [{
        user_id: user.id, user_name: user.username, test_id: t.id, test_name: t.title,
        answers, score_percent: score, passed, submitted_at: new Date().toISOString()
      }]);
      if (passed) await API.patch('users', `id=eq.${user.id}`, { tests_passed: (user.tests_passed || 0) + 1 });
      UI.app().innerHTML = `<div class="card card-center">
        <h1 class="neon-title">${passed ? '✅ Тест сдан!' : '❌ Не сдано'}</h1>
        <p>Результат: <b style="font-size:2em;color:${passed ? '#0f0' : '#f55'}">${score}%</b> (проходной ${t.passing_score}%)</p>
        <a class="btn btn-primary" href="#/tests">Готово</a></div>`;
    };
  },

  // ---------- ОТЧЁТЫ ----------
  async reports(user) {
    UI.topbar(user); UI.bgImg('03_zadachi.jpg');
    const lv = RoleUtils.highestLevel(user);
    const mine = await API.get('reports', `user_id=eq.${user.id}&select=*&order=created_at.desc&limit=50`);
    let toReview = [];
    if (lv <= 8) toReview = await API.get('reports', "status=eq.pending&select=*&order=created_at.desc&limit=50");
    UI.app().innerHTML = `
      <div class="page-head"><h1 class="neon-title">📄 Отчёты</h1>
        <a class="btn btn-primary" href="#/reports/new">+ Подать отчёт</a></div>
      ${toReview.length ? `<div class="card"><h3>🔍 На проверке (${toReview.length})</h3>
        ${toReview.map(r => `<div class="list-row"><b>${UI.esc(r.title)}</b> — ${UI.esc(r.user_name)} <span class="small-text">${UI.fmtDate(r.created_at)}</span>
          <button class="btn btn-sm btn-primary" data-acc="${r.id}">✔ Принять</button>
          <button class="btn btn-sm btn-danger" data-rej="${r.id}">✘ Отклонить</button></div>`).join('')}</div>` : ''}
      <div class="card"><h3>Мои отчёты</h3>
        ${mine.map(r => `<div class="list-row">${UI.esc(r.title)} — <span class="tag tag-${r.status}">${r.status === 'pending' ? 'на проверке' : r.status === 'accepted' ? 'принят' : 'отклонён'}</span>
          <span class="small-text">${UI.fmtDate(r.created_at)}</span>
          ${r.review_comment ? `<p class="small-text">Комментарий: ${UI.esc(r.review_comment)}</p>` : ''}</div>`).join('') || '<p class="small-text">У вас пока нет отчётов.</p>'}
      </div>`;
    document.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => this.reviewReport(b.dataset.acc, 'accepted', ''));
    document.querySelectorAll('[data-rej]').forEach(b => b.onclick = () => {
      const c = prompt('Комментарий к отклонению:'); if (c === null) return;
      this.reviewReport(b.dataset.rej, 'rejected', c);
    });
  },

  async reviewReport(id, status, comment) {
    try {
      await API.patch('reports', `id=eq.${id}`, { status, review_comment: comment || null, reviewed_at: new Date().toISOString() });
      UI.toast('Отчёт ' + (status === 'accepted' ? 'принят' : 'отклонён'), 'success');
      const u = await Auth.me(); this.reports(u);
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  async reportForm(user) {
    UI.topbar(user); UI.bgImg('03_zadachi.jpg');
    UI.app().innerHTML = `
      <div class="auth-card card"><h1 class="neon-title">Новый отчёт</h1>
      <form id="repForm">
        <label>Заголовок</label><input name="title" required class="input">
        <label>Описание</label><textarea name="description" required class="input" rows="5"></textarea>
        <label>Тип</label><select name="category" class="input">
          <option value="daily">Ежедневный</option><option value="weekly">Еженедельный</option>
          <option value="monthly">Месячный</option><option value="special">Особый</option></select>
        <button class="btn btn-primary btn-block" type="submit">Отправить</button>
      </form></div>`;
    document.getElementById('repForm').onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      try {
        await API.post('reports', [{
          title: f.get('title'), description: f.get('description'), category: f.get('category'),
          user_id: user.id, user_name: user.username,
          role: RoleUtils.primaryRole(user), department: user.department, status: 'pending'
        }]);
        await API.patch('users', `id=eq.${user.id}`, { reports_count: (user.reports_count || 0) + 1 });
        UI.toast('Отчёт отправлен на проверку', 'success'); location.hash = '#/reports';
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // ---------- ПРОФИЛЬ ----------
  async profile(user) {
    UI.topbar(user); UI.bgImg('07_reglament.jpg');
    const notifs = await API.get('notifications', `user_id=eq.${user.id}&select=*&order=created_at.desc&limit=20`);
    const attempts = await API.get('test_attempts', `user_id=eq.${user.id}&select=test_name,score_percent,passed,submitted_at&order=submitted_at.desc&limit=10`);
    UI.app().innerHTML = `
      <div class="card"><h1 class="neon-title">👤 ${UI.esc(user.username)}</h1>
        ${UI.roleBadge(user)}
        <table class="kv">
          <tr><td>Email</td><td>${UI.esc(user.email)}</td></tr>
          <tr><td>Отдел</td><td>${UI.esc(user.department || '—')}</td></tr>
          <tr><td>Должности</td><td>${RoleUtils.names(user).map(UI.esc.bind(UI)).join(', ') || '—'}</td></tr>
          <tr><td>Отчётов сдано</td><td>${user.reports_count || 0}</td></tr>
          <tr><td>Тестов сдано</td><td>${user.tests_passed || 0}</td></tr>
          <tr><td>Последний вход</td><td>${UI.fmtDate(user.last_login)}</td></tr>
        </table></div>
      <div class="two-col">
        <div class="card"><h3>🔔 Уведомления</h3>
          ${notifs.map(n => `<div class="list-row">${n.icon || '🔔'} <b>${UI.esc(n.title)}</b><p class="small-text">${UI.esc(n.content)} · ${UI.fmtDate(n.created_at)}</p></div>`).join('') || '<p class="small-text">Нет уведомлений</p>'}</div>
        <div class="card"><h3>🎓 Мои попытки тестов</h3>
          ${attempts.map(a => `<div class="list-row">${UI.esc(a.test_name)} — <b style="color:${a.passed ? '#0f0' : '#f55'}">${a.score_percent}%</b> <span class="small-text">${UI.fmtDate(a.submitted_at)}</span></div>`).join('') || '<p class="small-text">Попыток пока нет</p>'}</div>
      </div>`;
  },

  // ---------- АДМИН ----------
  async admin(user) {
    UI.topbar(user); UI.bgImg('06_zayavleniya.jpg');
    const lv = RoleUtils.highestLevel(user);
    if (lv > 3) { UI.toast('Недостаточно прав', 'error'); return location.hash = '#/dashboard'; }
    const pending = await API.get('users', "status=eq.pending&select=*&order=created_at.desc&limit=100");
    const all = await API.get('users', "status=eq.active&select=*&order=username.asc&limit=200");
    UI.app().innerHTML = `
      <div class="page-head"><h1 class="neon-title">⚙️ Админ-панель</h1></div>
      <div class="card"><h3>📝 Заявки на регистрацию (${pending.length})</h3>
        ${pending.map(p => `<div class="list-row"><b>${UI.esc(p.username)}</b> (${UI.esc(p.email)}) · ${UI.esc(p.department || '—')} <span class="small-text">${UI.fmtDate(p.created_at)}</span>
          <button class="btn btn-sm btn-primary" data-appr="${p.id}">✔ Одобрить</button>
          <button class="btn btn-sm btn-danger" data-rej="${p.id}">✘ Отклонить</button></div>`).join('') || '<p class="small-text">Новых заявок нет.</p>'}</div>
      <div class="card"><h3>👥 Сотрудники (${all.length})</h3>
        <table class="users-table"><tr><th>Логин</th><th>Должности</th><th>Отдел</th><th></th></tr>
        ${all.map(u => `<tr><td>${UI.esc(u.username)}</td><td>${u.roles.map(r => `<span style="color:${ROLES[r] ? ROLES[r].color : '#888'}">${ROLES[r] ? ROLES[r].icon + ' ' + ROLES[r].name : UI.esc(r)}</span>`).join('<br>') || '—'}</td><td>${UI.esc(u.department || '—')}</td>
          <td><button class="btn btn-sm btn-ghost" data-roles="${u.id}">Роли</button>
          ${u.id !== user.id ? `<button class="btn btn-sm btn-danger" data-ban="${u.id}">Забанить</button>` : ''}</td></tr>`).join('')}</table></div>
      <div id="roleModal"></div>`;
    document.querySelectorAll('[data-appr]').forEach(b => b.onclick = async () => {
      await API.patch('users', `id=eq.${b.dataset.appr}`, { status: 'active' });
      UI.toast('Пользователь одобрен', 'success'); this.admin(user);
    });
    document.querySelectorAll('[data-rej]').forEach(b => b.onclick = async () => {
      if (!confirm('Отклонить заявку и удалить пользователя?')) return;
      await API.del('users', `id=eq.${b.dataset.rej}`);
      UI.toast('Заявка отклонена', 'success'); this.admin(user);
    });
    document.querySelectorAll('[data-ban]').forEach(b => b.onclick = async () => {
      if (!confirm('Забанить пользователя?')) return;
      await API.patch('users', `id=eq.${b.dataset.ban}`, { status: 'banned' });
      UI.toast('Пользователь забанен', 'success'); this.admin(user);
    });
    document.querySelectorAll('[data-roles]').forEach(b => b.onclick = () => this.roleEditor(user, b.dataset.roles));
  },

  async roleEditor(adminUser, targetId) {
    const rows = await API.get('users', `id=eq.${targetId}&select=*`);
    const t = rows[0];
    const grantable = Object.entries(ROLES).filter(([k, r]) => RoleUtils.canGrant(adminUser, k));
    document.getElementById('roleModal').innerHTML = `
      <div class="modal-back" id="roleModalBack">
        <div class="card modal">
          <h3>Должности: ${UI.esc(t.username)}</h3>
          <div id="roleList">
            ${grantable.map(([k, r]) => `<label class="radio"><input type="checkbox" data-role="${k}" ${t.roles.includes(k) ? 'checked' : ''}> ${r.icon} ${UI.esc(r.name)}</label>`).join('')}
          </div>
          <button class="btn btn-primary" id="saveRoles">Сохранить</button>
          <button class="btn btn-ghost" id="closeRoles">Закрыть</button>
        </div></div>`;
    document.getElementById('closeRoles').onclick = () => document.getElementById('roleModal').innerHTML = '';
    document.getElementById('saveRoles').onclick = async () => {
      const sel = [...document.querySelectorAll('[data-role]:checked')].map(c => c.dataset.role);
      await API.patch('users', `id=eq.${t.id}`, { roles: sel });
      UI.toast('Роли обновлены', 'success');
      document.getElementById('roleModal').innerHTML = '';
      this.admin(adminUser);
    };
  }
};
