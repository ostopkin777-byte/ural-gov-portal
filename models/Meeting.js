/**
 * Модель Meeting для PostgreSQL (Supabase)
 */
const { createModel } = require('../lib/db');

module.exports = createModel('meetings');
