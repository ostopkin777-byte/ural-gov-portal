// Авторизация: логин через проверку bcrypt-хэша из таблицы users
const Auth = {
  SESSION_KEY: 'ural_session',

  save(user) {
    localStorage.setItem(this.SESSION_KEY, JSON.stringify({ id: user.id, username: user.username }));
  },
  clear() {
    localStorage.removeItem(this.SESSION_KEY);
  },
  current() {
    try { return JSON.parse(localStorage.getItem(this.SESSION_KEY)); }
    catch (e) { return null; }
  },

  async login(username, password) {
    const rows = await API.get('users', `username=eq.${encodeURIComponent(username)}&select=*`);
    if (!rows.length) throw new Error('Пользователь не найден');
    const user = rows[0];
    if (user.status !== 'active') throw new Error('Аккаунт на рассмотрении у администратора');
    if (!bcrypt.compareSync(password, user.password)) throw new Error('Неверный пароль');
    await API.patch('users', `id=eq.${user.id}`, { last_login: new Date().toISOString() });
    this.save(user);
    return user;
  },

  async register({ username, email, password, department }) {
    const exists = await API.get('users', `or=(username.eq.${encodeURIComponent(username)},email.eq.${encodeURIComponent(email)})`);
    if (exists.length) throw new Error('Логин или email уже занят');
    const hash = bcrypt.hashSync(password, 10);
    const rows = await API.post('users', [{
      username, email, password: hash,
      department: department || 'Не указан',
      roles: [], status: 'pending'
    }]);
    return rows[0];
  },

  async me() {
    const s = this.current();
    if (!s) return null;
    const rows = await API.get('users', `id=eq.${s.id}&select=*`);
    if (!rows.length || rows[0].status !== 'active') { this.clear(); return null; }
    return rows[0];
  }
};
