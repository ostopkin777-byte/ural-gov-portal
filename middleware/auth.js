const ROLES = require('../models/User').ROLES;

// Требует входа в систему
function requireAuth(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }
  req.flash('error', 'Необходимо войти в систему');
  res.redirect('/auth/login');
}

// Требует активный аккаунт (одобрен админом)
function requireActive(req, res, next) {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    req.flash('error', 'Необходимо войти в систему');
    return res.redirect('/auth/login');
  }
  if (req.user.status === 'pending') {
    req.flash('error', 'Ваш аккаунт ещё не одобрен администратором');
    return res.redirect('/auth/pending');
  }
  if (req.user.status === 'suspended' || req.user.status === 'banned') {
    req.flash('error', 'Ваш аккаунт заблокирован. Обратитесь к администрации');
    return res.redirect('/auth/login');
  }
  next();
}

// Уровень пользователя (меньше = выше)
function getLevel(user) {
  if (!user) return 100;
  return user.getHighestLevel ? user.getHighestLevel() : 100;
}

// Требует уровень не ниже указанного (0 = сис админ, 3 = администрация)
function requireLevel(maxLevel) {
  return (req, res, next) => {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      req.flash('error', 'Необходимо войти в систему');
      return res.redirect('/auth/login');
    }
    const level = getLevel(req.user);
    if (level > maxLevel) {
      req.flash('error', 'Недостаточно прав для этого действия');
      return res.redirect('/dashboard');
    }
    next();
  };
}

// Требует определённую роль
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      req.flash('error', 'Необходимо войти в систему');
      return res.redirect('/auth/login');
    }
    const hasRole = roles.some(r => req.user.roles && req.user.roles.includes(r));
    if (!hasRole) {
      req.flash('error', 'У вас нет доступа к этому разделу');
      return res.redirect('/dashboard');
    }
    next();
  };
}

// Может ли пользователь выдавать роль (не выше своей)
function canGrantRole(myUser, roleKey) {
  if (!myUser || !ROLES[roleKey]) return false;
  const myLevel = getLevel(myUser);
  const targetLevel = ROLES[roleKey].level;
  // Сис админ может всё
  if (myUser.roles && myUser.roles.includes('sysadmin')) return true;
  return myLevel < targetLevel;
}

// Может ли редактировать другого пользователя
function canManageUser(myUser, targetUser) {
  if (!myUser) return false;
  if (myUser.roles && myUser.roles.includes('sysadmin')) return true;
  return getLevel(myUser) < getLevel(targetUser);
}

// Middleware для передачи данных пользователя в шаблоны
function attachUser(req, res, next) {
  res.locals.currentUser = req.user || null;
  res.locals.isAuthenticated = req.isAuthenticated ? req.isAuthenticated() : false;
  next();
}

// Проверка конкретного министерства
function requireDepartment(...deps) {
  return (req, res, next) => {
    const level = getLevel(req.user);
    // Вышестоящие видят всё
    if (level <= 8) return next();
    if (req.user.department && deps.includes(req.user.department)) {
      return next();
    }
    req.flash('error', 'Этот раздел доступен только сотрудникам вашего министерства');
    return res.redirect('/dashboard');
  };
}

module.exports = {
  requireAuth,
  requireActive,
  requireLevel,
  requireRole,
  canGrantRole,
  canManageUser,
  attachUser,
  requireDepartment,
  getLevel,
};
