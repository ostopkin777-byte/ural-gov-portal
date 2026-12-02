// Иерархия ролей (совпадает с models/User.js)
const ROLES = {
  sysadmin:            { name: 'Системный администратор',          level: 0,  color: '#ff00ff', icon: '🛡️' },
  main_admin:          { name: 'Главная администрация',            level: 1,  color: '#ff33ff', icon: '⭐' },
  senior_admin:        { name: 'Старшая администрация',            level: 2,  color: '#ff66ff', icon: '👑' },
  admin:               { name: 'Администрация',                    level: 3,  color: '#9933ff', icon: '🏛️' },
  governor:            { name: 'Губернатор',                        level: 4,  color: '#00ffff', icon: '🏢' },
  first_vice_governor: { name: 'Первый вице-губернатор',            level: 5,  color: '#00ddff', icon: '🌟' },
  vice_governor:       { name: 'Вице-губернатор',                  level: 6,  color: '#00bbff', icon: '💫' },
  head_apparatus:      { name: 'Руководитель аппарата правительства', level: 7, color: '#4488ff', icon: '📋' },
  deputy_head_apparatus:{ name: 'Заместитель руководителя аппарата', level: 8,  color: '#6699ff', icon: '📁' },
  minister_vd:         { name: 'Министр внутренних дел',            level: 9,  color: '#00ff00', icon: '🛡️' },
  minister_yust:       { name: 'Министр юстиции',                  level: 9,  color: '#33ff33', icon: '⚖️' },
  minister_oborony:    { name: 'Министр обороны',                  level: 9,  color: '#66ff66', icon: '🎖️' },
  minister_kultury:    { name: 'Министр культуры',                 level: 9,  color: '#99ff99', icon: '🎭' },
  minister_zdorovya:   { name: 'Министр здравоохранения',          level: 9,  color: '#ccffcc', icon: '🏥' },
  deputy_minister_vd:  { name: 'Зам. министра внутренних дел',      level: 10, color: '#00cc00', icon: '🔰' },
  deputy_minister_yust:{ name: 'Зам. министра юстиции',            level: 10, color: '#22cc22', icon: '📜' },
  deputy_minister_oborony:{ name: 'Зам. министра обороны',         level: 10, color: '#44cc44', icon: '🎯' },
  deputy_minister_kultury:{ name: 'Зам. министра культуры',        level: 10, color: '#66cc66', icon: '🎨' },
  deputy_minister_zdorovya:{ name: 'Зам. министра здравоохранения',level: 10, color: '#88cc88', icon: '💊' },
  employee_apparatus:  { name: 'Сотрудник аппарата правительства',  level: 11, color: '#ffff00', icon: '📝' },
  press_secretary:     { name: 'Пресс-секретарь',                  level: 12, color: '#ffcc00', icon: '📰' }
};

const RoleUtils = {
  highestLevel(user) {
    if (!user || !user.roles || !user.roles.length) return 100;
    return Math.min(...user.roles.map(r => ROLES[r] ? ROLES[r].level : 100));
  },
  primaryRole(user) {
    if (!user || !user.roles || !user.roles.length) return null;
    let best = user.roles[0], lv = 100;
    for (const r of user.roles) if (ROLES[r] && ROLES[r].level < lv) { lv = ROLES[r].level; best = r; }
    return best;
  },
  info(user) {
    const p = this.primaryRole(user);
    return p && ROLES[p] ? ROLES[p] : { name: 'Без должности', color: '#888', icon: '❓', level: 100 };
  },
  canGrant(user, role) {
    return this.highestLevel(user) < (ROLES[role] ? ROLES[role].level : 100);
  },
  names(user) {
    return (user && user.roles || []).map(r => ROLES[r] ? ROLES[r].name : r);
  }
};
