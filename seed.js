require('dotenv').config();
const { initPool, query } = require('./lib/db');
const bcrypt = require('bcryptjs');

async function run() {
  const uri = process.env.DATABASE_URL;
  if (!uri) { console.error('❌ Укажите DATABASE_URL в .env'); process.exit(1); }

  initPool(uri);
  await query('SELECT NOW()');
  console.log('✅ Подключено к PostgreSQL');

  // 1. Системный администратор
  const adminLogin = process.env.SEED_ADMIN_USER || 'admin';
  const adminPass = process.env.SEED_ADMIN_PASS || 'admin123';
  const exists = await query("SELECT id FROM users WHERE $1 = ANY(roles)", [adminLogin]);
  if (exists.rows.length === 0) {
    const hash = await bcrypt.hash(adminPass, 10);
    await query(
      `INSERT INTO users (username, email, password, roles, status, department) VALUES ($1,$2,$3,$4,$5,$6)`,
      [adminLogin, 'admin@uralgov.ru', hash, ['sysadmin'], 'active', 'Аппарат правительства']
    );
    console.log(`👑 Админ создан: ${adminLogin} / ${adminPass}`);
  } else {
    console.log(`👑 Админ уже существует`);
  }

  // 2. Демо-пользователи
  const demoUsers = [
    { username: 'governor', roles: ['governor'], department: 'Аппарат правительства' },
    { username: 'min_vd', roles: ['minister_vd'], department: 'Министерство внутренних дел' },
    { username: 'press', roles: ['press_secretary'], department: 'Аппарат правительства' },
    { username: 'employee', roles: ['employee_apparatus'], department: 'Министерство культуры' },
  ];
  for (const d of demoUsers) {
    const u = await query("SELECT id FROM users WHERE username = $1", [d.username]);
    if (u.rows.length === 0) {
      const hash = await bcrypt.hash('demo123', 10);
      await query(
        `INSERT INTO users (username, email, password, roles, status, department) VALUES ($1,$2,$3,$4,$5,$6)`,
        [d.username, `${d.username}@uralgov.ru`, hash, d.roles, 'active', d.department]
      );
      console.log(`👤 Создан: ${d.username}`);
    }
  }

  // 3. Новости
  const newsCount = await query("SELECT COUNT(*) FROM news");
  if (parseInt(newsCount.rows[0].count) === 0) {
    await query(
      `INSERT INTO news (title, content, category, pinned) VALUES 
       ('Открытие портала Правительства', 'Рады представить единый портал для обучения и работы правительства Уральск Онлайн.', 'official', true),
       ('График аттестации сотрудников', 'В этом месяце все сотрудники аппарата проходят обязательное тестирование.', 'urgent', false),
       ('Министерство культуры запускает программу', 'Новая программа мероприятий для жителей Уральска.', 'culture', false)`
    );
    console.log('📰 Демо-новости созданы');
  }

  // 4. Голосование
  const votesCount = await query("SELECT COUNT(*) FROM votes");
  if (parseInt(votesCount.rows[0].count) === 0) {
    await query(
      `INSERT INTO votes (title, description, options, created_by_name, status) VALUES 
       ('Об обязательности еженедельных отчётов', 'Голосование о введении обязательной сдачи отчётов каждый понедельник.', '[{"text":"За","votes":[]},{"text":"Против","votes":[]},{"text":"Воздержался","votes":[]}]', 'admin', 'active')`
    );
    console.log('🗳️ Демо-голосование создано');
  }

  console.log('\n🎉 Инициализация завершена!');
  process.exit(0);
}

run().catch(e => { console.error('❌ Ошибка:', e.message); process.exit(1); });
