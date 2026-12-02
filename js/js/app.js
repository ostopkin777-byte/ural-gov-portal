// Роутер SPA
const Router = {
  async go() {
    const hash = location.hash || '#/login';
    const parts = hash.replace('#/', '').split('/');
    const page = parts[0] || 'login';
    const param = parts[1];

    const publicPages = ['login', 'register'];
    let user = null;
    try { user = await Auth.me(); } catch (e) { user = null; }

    if (!user && !publicPages.includes(page)) return this.render('login');
    if (user && publicPages.includes(page)) return this.render('dashboard');

    this.render(page, param, user);
  },

  async render(page, param, user) {
    const P = Pages;
    try {
      switch (page) {
        case 'login': return P.login();
        case 'register': return P.register();
        case 'dashboard': return P.dashboard(user);
        case 'news':
          if (param === 'new') return P.newsForm(user);
          if (param) return P.newsView(user, param);
          return P.news(user);
        case 'votes':
          if (param === 'new') return P.voteForm(user);
          return P.votes(user);
        case 'meetings':
          if (param === 'new') return P.meetingForm(user);
          return P.meetings(user);
        case 'tests': return P.tests(user);
        case 'reports':
          if (param === 'new') return P.reportForm(user);
          return P.reports(user);
        case 'profile': return P.profile(user);
        case 'admin': return P.admin(user);
        default: return P.dashboard(user);
      }
    } catch (err) {
      console.error(err);
      UI.toast('Ошибка: ' + err.message, 'error');
    }
  }
};

window.addEventListener('hashchange', () => Router.go());
window.addEventListener('DOMContentLoaded', () => Router.go());
