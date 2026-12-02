// UI-хелперы
const UI = {
  app() { return document.getElementById('app'); },

  esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  },

  fmtDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  },

  bgImg(file) {
    document.body.style.backgroundImage = file ? `url('images/${file}')` : '';
  },

  toast(msg, type) {
    let t = document.getElementById('toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      t.className = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.className = 'toast show ' + (type || 'info');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => { t.className = 'toast'; }, 3500);
  },

  roleBadge(user) {
    const info = RoleUtils.info(user);
    return `<span class="role-badge" style="color:${info.color};border-color:${info.color}">${info.icon} ${this.esc(info.name)}</span>`;
  },

  nav(user) {
    const lv = RoleUtils.highestLevel(user);
    const items = [
      ['#/dashboard', '🏠 Главная', true],
      ['#/news', '📰 Новости', true],
      ['#/votes', '🗳️ Голосования', true],
      ['#/meetings', '📅 Собрания', true],
      ['#/tests', '🎓 Аттестация', true],
      ['#/reports', '📄 Отчёты', true],
      ['#/profile', '👤 Профиль', true],
      ['#/admin', '⚙️ Админ-панель', lv <= 3],
    ];
    return items.filter(i => i[2]).map(i => `<a href="${i[0]}" class="nav-link">${i[1]}</a>`).join('');
  },

  topbar(user) {
    const bar = document.getElementById('topbar');
    const info = RoleUtils.info(user);
    bar.hidden = false;
    document.getElementById('mainNav').innerHTML = this.nav(user);
    document.getElementById('topUser').innerHTML =
      `<span class="tu-name" style="color:${info.color}">${this.esc(user.username)}</span>
       <button class="btn btn-ghost btn-sm" id="logoutBtn">Выйти</button>`;
    document.getElementById('logoutBtn').onclick = () => { Auth.clear(); location.hash = '#/login'; location.reload(); };
  },

  hideTopbar() { document.getElementById('topbar').hidden = true; }
};
