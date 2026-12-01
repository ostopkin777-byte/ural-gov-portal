/**
 * Seed-скрипт: создаёт первого системного администратора и демо-данные.
 *
 * Запуск:  node seed.js
 * Перед запуском заполните MONGO_URI в файле .env
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./models/User');
const News = require('./models/News');
const Vote = require('./models/Vote');
const Meeting = require('./models/Meeting');
const Report = require('./models/Report');
const { TestTemplate, Question } = require('./models/Test');

async function run() {
  const uri = process.env.MONGO_URI;
  console.log('🔌 Подключение к:', uri ? uri.replace(/\/\/.*@/, '//***@') : 'localhost');
  await mongoose.connect(uri);
  console.log('✅ Подключено');

  // ---- 1. Системный администратор ----
  const ADMIN_LOGIN = process.env.SEED_ADMIN_USER || 'admin';
  const ADMIN_PASS = process.env.SEED_ADMIN_PASS || 'admin123';

  let sysadmin = await User.findOne({ username: ADMIN_LOGIN });
  if (!sysadmin) {
    sysadmin = await User.create({
      username: ADMIN_LOGIN,
      email: 'admin@uralgov.ru',
      password: await bcrypt.hash(ADMIN_PASS, 10),
      roles: ['sysadmin'],
      status: 'active',
      department: 'Аппарат правительства',
    });
    console.log(`👑 Создан системный администратор: ${ADMIN_LOGIN} / ${ADMIN_PASS}`);
  } else {
    console.log(`👑 Администратор ${ADMIN_LOGIN} уже существует`);
  }

  // ---- 2. Демо-пользователи ----
  const demoUsers = [
    { username: 'governor', roles: ['governor'], department: 'Аппарат правительства' },
    { username: 'min_vd', roles: ['minister_vd'], department: 'Министерство внутренних дел' },
    { username: 'press', roles: ['press_secretary'], department: 'Аппарат правительства' },
    { username: 'employee', roles: ['employee_apparatus'], department: 'Министерство культуры' },
  ];

  for (const d of demoUsers) {
    const exists = await User.findOne({ username: d.username });
    if (!exists) {
      await User.create({
        username: d.username,
        email: `${d.username}@uralgov.ru`,
        password: await bcrypt.hash('demo123', 10),
        roles: d.roles,
        status: 'active',
        department: d.department,
      });
      console.log(`👤 Создан: ${d.username}`);
    }
  }

  // ---- 3. Демо-новости ----
  if ((await News.countDocuments()) === 0) {
    await News.create([
      {
        title: 'Открытие портала Правительства',
        content: 'Уважаемые сотрудники! Рады представить единый портал для обучения, тестирования и работы правительства Уральск Онлайн.',
        category: 'official', pinned: true,
        author: sysadmin._id, authorName: sysadmin.username,
      },
      {
        title: 'График аттестации сотрудников',
        content: 'В этом месяце все сотрудники аппарата правительства проходят обязательное тестирование.',
        category: 'urgent',
        author: sysadmin._id, authorName: sysadmin.username,
      },
      {
        title: 'Министерство культуры запускает программу',
        content: 'Новая программа мероприятий для жителей Уральска.',
        category: 'culture', department: 'Министерство культуры',
        author: sysadmin._id, authorName: sysadmin.username,
      },
    ]);
    console.log('📰 Созданы демо-новости');
  }

  // ---- 4. Демо-голосование ----
  if ((await Vote.countDocuments()) === 0) {
    await Vote.create({
      title: 'Об обязательности еженедельных отчётов',
      description: 'Голосование о введении обязательной сдачи отчётов каждый понедельник.',
      options: [
        { text: 'За', votes: [] },
        { text: 'Против', votes: [] },
        { text: 'Воздержался', votes: [] },
      ],
      createdBy: sysadmin._id,
      createdByName: sysadmin.username,
    });
    console.log('🗳️  Создано демо-голосование');
  }

  // ---- 5. Демо-собрание ----
  if ((await Meeting.countDocuments()) === 0) {
    await Meeting.create({
      title: 'Общее собрание правительства',
      description: 'Еженедельная встреча администрации и министров.',
      datetime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      location: 'Онлайн',
      createdBy: sysadmin._id,
      createdByName: sysadmin.username,
    });
    console.log('📅 Создано демо-собрание');
  }

  // ---- 6. Демо-тест ----
  if ((await TestTemplate.countDocuments()) === 0) {
    const q1 = await Question.create({
      text: 'Что означает аббревиатура RP в контексте проекта?',
      options: ['Role Play (ролевая игра)', 'Real Police', 'Regional Program'],
      correctAnswerIndex: 0,
    });
    const q2 = await Question.create({
      text: 'Кто выдаёт роли на портале?',
      options: ['Любой пользователь', 'Вышестоящий по иерархии сотрудник', 'Только губернатор'],
      correctAnswerIndex: 1,
    });
    await TestTemplate.create({
      title: 'Вступительный тест сотрудника',
      description: 'Базовые знания о проекте и портале.',
      passingScore: 70,
      questions: [q1._id, q2._id],
      createdBy: sysadmin._id,
      createdByName: sysadmin.username,
    });
    console.log('🎓 Создан демо-тест');
  }

  console.log('\n🎉 Инициализация завершена!');
  console.log('   Логин sysadmin: ' + ADMIN_LOGIN + ' / ' + ADMIN_PASS);
  console.log('   Демо-пользователи: пароль "demo123"');
  await mongoose.disconnect();
}

run().catch((e) => { console.error('❌ Ошибка:', e.message); process.exit(1); });
