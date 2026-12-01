require('dotenv').config();
const { initPool, query } = require('../lib/db');

async function autoCreateAdmin() {
  try {
    const bcrypt = require('bcryptjs');
    const adminLogin = process.env.SEED_ADMIN_USER || 'admin';
    const adminPass = process.env.SEED_ADMIN_PASS || 'admin123';

    // Проверяем, есть ли sysadmin
    const res = await query("SELECT id FROM users WHERE 'sysadmin' = ANY(roles) LIMIT 1");
    if (res.rows.length > 0) return;

    // Создаём администратора
    const hash = await bcrypt.hash(adminPass, 10);
    await query(
      `INSERT INTO users (username, email, password, roles, status, department)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [adminLogin, 'admin@uralgov.ru', hash, ['sysadmin'], 'active', 'Аппарат правительства']
    );
    console.log(`👑 Создан системный администратор: ${adminLogin} / ${adminPass}`);
    console.log(`   ⚠️  СРОЧНО смените пароль после первого входа!`);
  } catch (err) {
    console.error('Ошибка авто-создания админа:', err.message);
  }
}

async function connectDB() {
  const uri = process.env.DATABASE_URL || process.env.MONGO_URI;
  if (!uri || !uri.includes('postgres')) {
    console.error('❌ Укажите DATABASE_URL в .env (строка из Supabase PostgreSQL)');
    console.log('⚠️  Формат: postgresql://postgres:[password]@db.[ref].supabase.co:5432/postgres');
    return;
  }

  try {
    initPool(uri);
    // Тестовый запрос
    await query('SELECT NOW()');
    console.log('✅ PostgreSQL подключена успешно (Supabase)');
    await autoCreateAdmin();
  } catch (err) {
    console.error('❌ Ошибка подключения PostgreSQL:', err.message);
    console.log('⚠️  Проверьте DATABASE_URL в .env и что SQL-миграция выполнена');
  }
}

module.exports = { connectDB };
