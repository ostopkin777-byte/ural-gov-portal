const mongoose = require('mongoose');

// Иерархия ролей: чем меньше число, тем выше статус
const ROLES = {
  sysadmin: { name: 'Системный администратор', level: 0, color: '#ff00ff', icon: '🛡️' },
  main_admin: { name: 'Главная администрация', level: 1, color: '#ff33ff', icon: '⭐' },
  senior_admin: { name: 'Старшая администрация', level: 2, color: '#ff66ff', icon: '👑' },
  admin: { name: 'Администрация', level: 3, color: '#9933ff', icon: '🏛️' },
  governor: { name: 'Губернатор', level: 4, color: '#00ffff', icon: '🏢' },
  first_vice_governor: { name: 'Первый вице-губернатор', level: 5, color: '#00ddff', icon: '🌟' },
  vice_governor: { name: 'Вице-губернатор', level: 6, color: '#00bbff', icon: '💫' },
  head_apparatus: { name: 'Руководитель аппарата правительства', level: 7, color: '#4488ff', icon: '📋' },
  deputy_head_apparatus: { name: 'Заместитель руководителя аппарата', level: 8, color: '#6699ff', icon: '📁' },
  minister_vd: { name: 'Министр внутренних дел', level: 9, color: '#00ff00', icon: '🛡️' },
  minister_yust: { name: 'Министр юстиции', level: 9, color: '#33ff33', icon: '⚖️' },
  minister_oborony: { name: 'Министр обороны', level: 9, color: '#66ff66', icon: '🎖️' },
  minister_kultury: { name: 'Министр культуры', level: 9, color: '#99ff99', icon: '🎭' },
  minister_zdorovya: { name: 'Министр здравоохранения', level: 9, color: '#ccffcc', icon: '🏥' },
  deputy_minister_vd: { name: 'Зам. министра внутренних дел', level: 10, color: '#00cc00', icon: '🔰' },
  deputy_minister_yust: { name: 'Зам. министра юстиции', level: 10, color: '#22cc22', icon: '📜' },
  deputy_minister_oborony: { name: 'Зам. министра обороны', level: 10, color: '#44cc44', icon: '🎯' },
  deputy_minister_kultury: { name: 'Зам. министра культуры', level: 10, color: '#66cc66', icon: '🎨' },
  deputy_minister_zdorovya: { name: 'Зам. министра здравоохранения', level: 10, color: '#88cc88', icon: '💊' },
  employee_apparatus: { name: 'Сотрудник аппарата правительства', level: 11, color: '#ffff00', icon: '📝' },
  press_secretary: { name: 'Пресс-секретарь', level: 12, color: '#ffcc00', icon: '📰' },
  pending: { name: 'Ожидает подтверждения', level: 100, color: '#888888', icon: '⏳' },
};

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  roles: [{ type: String, enum: Object.keys(ROLES).filter(r => r !== 'pending') }],
  department: { type: String, default: null }, // закреплённое министерство
  status: { type: String, enum: ['pending', 'active', 'suspended', 'banned'], default: 'pending' },
  avatar: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  lastLogin: { type: Date },
  reportsCount: { type: Number, default: 0 },
  testsPassed: { type: Number, default: 0 },
  notes: { type: String, default: '' }, // заметки администратора
});

// Индекс для быстрого поиска по статусу
userSchema.index({ status: 1 });
userSchema.index({ roles: 1 });

// Метод: получить самый высокий уровень роли
userSchema.methods.getHighestLevel = function() {
  if (!this.roles || this.roles.length === 0) return 100;
  let minLevel = 100;
  for (const role of this.roles) {
    if (ROLES[role] && ROLES[role].level < minLevel) {
      minLevel = ROLES[role].level;
    }
  }
  return minLevel;
};

// Метод: может ли выдавать роль
userSchema.methods.canGrantRole = function(roleToGrant) {
  const myLevel = this.getHighestLevel();
  const targetLevel = ROLES[roleToGrant] ? ROLES[roleToGrant].level : 100;
  return myLevel < targetLevel; // чем меньше level, тем выше статус
};

// Метод: получить текстовое название всех ролей
userSchema.methods.getRoleNames = function() {
  if (!this.roles) return [];
  return this.roles.map(r => ROLES[r] ? ROLES[r].name : r);
};

// Метод: получить первую (главную) роль
userSchema.methods.getPrimaryRole = function() {
  if (!this.roles || this.roles.length === 0) return 'pending';
  let primary = this.roles[0];
  let minLevel = 100;
  for (const role of this.roles) {
    if (ROLES[role] && ROLES[role].level < minLevel) {
      minLevel = ROLES[role].level;
      primary = role;
    }
  }
  return primary;
};

// Метод: получить данные роли
userSchema.methods.getRoleInfo = function() {
  const primary = this.getPrimaryRole();
  return ROLES[primary] || { name: primary, level: 99, color: '#888', icon: '❓' };
};

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;
