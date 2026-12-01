/**
 * Модель Vote для PostgreSQL (Supabase)
 */
const { createModel } = require('../lib/db');

module.exports = createModel('votes');
