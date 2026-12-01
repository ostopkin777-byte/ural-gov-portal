/**
 * Модель Test для PostgreSQL (Supabase)
 */
const { createModel } = require('../lib/db');

module.exports = {
  TestTemplate: createModel('tests'),
  UserTestAttempt: createModel('test_attempts'),
  Question: createModel('questions'),
};
