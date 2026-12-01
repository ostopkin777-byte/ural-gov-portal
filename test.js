require('dotenv').config();
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const request = require('supertest');

let mongod;
let agent; // authenticated agent

// Мокируем server.js: не запускаем listen при require
process.env.PORT = '0';
const app = require('./server');

async function setup() {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);

  // Создаём sysadmin
  const User = require('./models/User');
  await User.create({
    username: 'sysadmin',
    email: 'sys@admin.ru',
    password: await bcrypt.hash('admin123', 10),
    roles: ['sysadmin'],
    status: 'active',
  });

  // Логинимся
  agent = request.agent(app);
  await agent
    .post('/auth/login')
    .type('form')
    .send({ username: 'sysadmin', password: 'admin123' });
}

async function teardown() {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
}

describe('Портал Правительства', () => {
  beforeAll(setup);
  afterAll(teardown);

  it('GET / -> 302 redirect', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(302);
  });

  it('GET /auth/login -> 200', async () => {
    const res = await request(app).get('/auth/login');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Вход');
  });

  it('GET /auth/register -> 200', async () => {
    const res = await request(app).get('/auth/register');
    expect(res.status).toBe(200);
  });

  it('POST /auth/register -> создание', async () => {
    const res = await request(app)
      .post('/auth/register')
      .type('form')
      .send({ username: 'newuser', email: 'new@test.ru', password: 'test1234', confirmPassword: 'test1234' });
    expect(res.status).toBe(302);
    const User = require('./models/User');
    const user = await User.findOne({ username: 'newuser' });
    expect(user).toBeTruthy();
    expect(user.status).toBe('pending');
  });

  it('GET /news (auth) -> 200', async () => {
    const res = await agent.get('/news');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Новости');
  });

  it('GET /votes (auth) -> 200', async () => {
    const res = await agent.get('/votes');
    expect(res.status).toBe(200);
  });

  it('GET /meetings (auth) -> 200', async () => {
    const res = await agent.get('/meetings');
    expect(res.status).toBe(200);
  });

  it('GET /tests (auth) -> 200', async () => {
    const res = await agent.get('/tests');
    expect(res.status).toBe(200);
  });

  it('GET /reports (auth) -> 200', async () => {
    const res = await agent.get('/reports');
    expect(res.status).toBe(200);
  });

  it('GET /admin (sysadmin) -> 200', async () => {
    const res = await agent.get('/admin');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Админ-панель');
  });

  it('GET /dashboard (auth) -> 200', async () => {
    const res = await agent.get('/dashboard');
    expect(res.status).toBe(200);
  });

  it('GET /dashboard/profile (auth) -> 200', async () => {
    const res = await agent.get('/dashboard/profile');
    expect(res.status).toBe(200);
  });

  it('Создание новости', async () => {
    const res = await agent
      .post('/news/create')
      .type('form')
      .send({ title: 'Тест новости', content: 'Текст новости', category: 'official' });
    expect(res.status).toBe(302);
    const News = require('./models/News');
    const news = await News.findOne({ title: 'Тест новости' });
    expect(news).toBeTruthy();
  });

  it('Создание голосования', async () => {
    const res = await agent
      .post('/votes/create')
      .type('form')
      .send({ title: 'Тест голосование', description: 'Описание', options: 'Да\nНет' });
    expect(res.status).toBe(302);
    const Vote = require('./models/Vote');
    const vote = await Vote.findOne({ title: 'Тест голосование' });
    expect(vote).toBeTruthy();
    expect(vote.options.length).toBe(2);
  });

  it('GET /css/style.css -> 200', async () => {
    const res = await request(app).get('/css/style.css');
    expect(res.status).toBe(200);
    expect(res.text).toContain('neon');
  });
});

