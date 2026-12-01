require('dotenv').config();
const mongoose = require('mongoose');

let mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/uralpravo';

// Авто-создание первого системного администратора, если база пуста
async function autoCreateAdmin() {
  try {
    const User = require('../models/User');
    const bcrypt = require('bcryptjs');
    const adminLogin = process.env.SEED_ADMIN_USER || 'admin';
    const adminPass = process.env.SEED_ADMIN_PASS || 'admin123';

    const exists = await User.findOne({ roles: 'sysadmin' });
    if (exists) return;

    await User.create({
      username: adminLogin,
      email: 'admin@uralgov.ru',
      password: await bcrypt.hash(adminPass, 10),
      roles: ['sysadmin'],
      status: 'active',
      department: 'Аппарат правительства',
    });
    console.log(`👑 Создан системный администратор: ${adminLogin} / ${adminPass}`);
    console.log(`   ⚠️  СРОЧНО смените пароль после первого входа!`);
  } catch (err) {
    console.error('Ошибка авто-создания админа:', err.message);
  }
}

async function connectDB() {
  try {
    await mongoose.connect(mongoURI);
    console.log('✅ MongoDB подключена успешно');
    await autoCreateAdmin();
  } catch (err) {
    console.error('❌ Ошибка подключения MongoDB:', err.message);
    console.log('⚠️  Проверьте MONGO_URI в файле .env (нужен бесплатный кластер MongoDB Atlas)');
  }
}

module.exports = { connectDB, mongoose };
