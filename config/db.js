require('dotenv').config();
const { configure } = require('../lib/db');
const https = require('https');

const REF = 'bwwqogqeswcegdmydkft';
let SUPA_URL = process.env.SUPABASE_URL || ('https://' + REF + '.supabase.co');
let SUPA_KEY = process.env.SUPABASE_SERVICE_KEY || '';

function restPing() {
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: new URL(SUPA_URL).hostname, port: 443, path: '/rest/v1/users?select=id&limit=1', method: 'GET',
      headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY },
      timeout: 15000,
    }, (res) => { let d = ''; res.on('data', c => d += c); res.on('end', () => resolve({ status: res.statusCode, body: d })); });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(new Error('timeout')); });
    req.end();
  });
}

async function autoCreateAdmin() {
  try {
    const User = require('../models/User');
    const bcrypt = require('bcryptjs');
    const login = process.env.SEED_ADMIN_USER || 'admin';
    const pass = process.env.SEED_ADMIN_PASS || 'admin123';
    const found = await User.findOne({ username: login });
    if (found) return;
    await User.create({
      username: login, email: 'admin@uralgov.ru', password: await bcrypt.hash(pass, 10),
      roles: ['sysadmin'], status: 'active', department: 'Аппарат правительства',
    });
    console.log(`👑 Создан системный администратор: ${login} / ${pass}`);
  } catch (e) { console.error('Ошибка авто-создания админа:', e.message); }
}

async function connectDB() {
  if (!SUPA_KEY) {
    console.error('❌ Не задан SUPABASE_SERVICE_KEY в .env');
    return;
  }
  configure(SUPA_URL, SUPA_KEY);
  try {
    const r = await restPing();
    if (r.status >= 400) { console.error('❌ Supabase API:', r.status, r.body.slice(0, 200)); return; }
    console.log('✅ Supabase подключена успешно (REST)');
    await autoCreateAdmin();
  } catch (e) {
    console.error('❌ Ошибка подключения Supabase:', e.message);
  }
}

module.exports = { connectDB };
