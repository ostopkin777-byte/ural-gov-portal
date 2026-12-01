/**
 * Модель Notification для PostgreSQL (Supabase)
 */
const { createModel } = require('../lib/db');

module.exports = createModel('notifications');
