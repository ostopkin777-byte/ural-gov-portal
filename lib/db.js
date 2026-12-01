const { Pool } = require('pg');
let pool;

function initPool(connectionString) {
  pool = new Pool({ connectionString, ssl: { rejectUnauthorized: false }, max: 5, idleTimeoutMillis: 30000 });
  pool.on('connect', () => console.log('✅ PostgreSQL подключен'));
  pool.on('error', (err) => console.error('❌ Ошибка пула PostgreSQL:', err));
}

async function query(text, params) {
  const res = await pool.query(text, params);
  return res;
}

function camelToSnake(str) { return str.replace(/[A-Z]/g, l => '_' + l.toLowerCase()); }
function snakeToCamel(str) { return str.replace(/_([a-z])/g, (_, l) => l.toUpperCase()); }

function transformForDB(obj) {
  const r = {};
  for (const [k, v] of Object.entries(obj)) r[camelToSnake(k)] = v;
  return r;
}
function transformFromDB(row) {
  if (!row) return null;
  const r = {};
  for (const [k, v] of Object.entries(row)) r[snakeToCamel(k)] = v;
  return r;
}

function wrapRow(tableName, row) {
  if (!row) return null;
  const obj = transformFromDB(row);
  obj._id = obj.id; // mongoose compat
  obj.save = async function () {
    const data = { ...this };
    delete data._id; delete data.save; delete data.delete; delete data.populate;
    const transformed = transformForDB(data);
    const sets = Object.keys(transformed).map((c, i) => `${c} = $${i + 1}`);
    const vals = [...Object.values(transformed), this.id];
    const res = await query(`UPDATE ${tableName} SET ${sets.join(', ')} WHERE id = $${vals.length} RETURNING *`, vals);
    return wrapRow(tableName, res.rows[0]);
  };
  obj.delete = async function () {
    await query(`DELETE FROM ${tableName} WHERE id = $1`, [this.id]);
  };
  return obj;
}

function createModel(tableName) {
  return {
    _table: tableName,

    async find(filter = {}, projection = null, options = {}) {
      // mongoose compat: find(filter, projection, options) or find(filter, options)
      if (projection && typeof projection === 'object' && !Array.isArray(projection) && (projection.sort || projection.limit || projection.skip || projection.populate)) {
        options = projection; projection = null;
      }
      let sql = `SELECT * FROM ${tableName}`;
      const values = []; const where = [];
      for (const [k, v] of Object.entries(filter || {})) {
        if (v === undefined) continue;
        const dbKey = camelToSnake(k);
        if (Array.isArray(v) && (dbKey === 'roles' || dbKey === 'invited_roles' || dbKey === 'eligible_roles' || dbKey === 'for_roles' || dbKey === 'attendees')) {
          // для массивов: проверяем пересечение
          where.push(`${dbKey} && $${values.length + 1}::text[]`);
          values.push(v);
        } else if (v && typeof v === 'object' && v.$in) {
          where.push(`${dbKey} = ANY($${values.length + 1})`);
          values.push(v.$in);
        } else if (v && typeof v === 'object' && v.$gte !== undefined) {
          where.push(`${dbKey} >= $${values.length + 1}`);
          values.push(v.$gte);
        } else if (v && typeof v === 'object' && v.$lte !== undefined) {
          where.push(`${dbKey} <= $${values.length + 1}`);
          values.push(v.$lte);
        } else {
          where.push(`${dbKey} = $${values.length + 1}`);
          values.push(v);
        }
      }
      if (where.length) sql += ' WHERE ' + where.join(' AND ');
      if (options.sort) {
        const s = Object.keys(options.sort).map(k => `${camelToSnake(k)} ${options.sort[k] === 1 ? 'ASC' : 'DESC'}`);
        sql += ' ORDER BY ' + s.join(', ');
      }
      if (options.limit) sql += ` LIMIT ${parseInt(options.limit)}`;
      if (options.skip || options.offset) sql += ` OFFSET ${parseInt(options.skip || options.offset)}`;
      const res = await query(sql, values);
      let rows = res.rows.map(r => wrapRow(tableName, r));
      // populate stub (returns same rows, caller should handle manually)
      rows.populate = async function() { return rows; };
      rows.sort = function(s) { return rows; };
      rows.limit = function(n) { return rows.slice(0, n); };
      return rows;
    },

    async findById(id) {
      if (!id) return null;
      const res = await query(`SELECT * FROM ${tableName} WHERE id = $1`, [id]);
      return res.rows[0] ? wrapRow(tableName, res.rows[0]) : null;
    },

    async findOne(filter = {}) {
      const res = await this.find(filter, null, { limit: 1 });
      return res[0] || null;
    },

    async create(data) {
      // handle mongoose-style: new Model({...}).save() and Model.create({...})
      const transformed = transformForDB(data);
      // remove undefined/null id if present
      delete transformed.id;
      const cols = Object.keys(transformed);
      const placeholders = cols.map((_, i) => `$${i + 1}`);
      const sql = `INSERT INTO ${tableName} (${cols.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`;
      const res = await query(sql, cols.map(c => transformed[c]));
      return wrapRow(tableName, res.rows[0]);
    },

    async findByIdAndUpdate(id, data, opts = {}) {
      const $set = data.$set || data;
      const $push = data.$push;
      const $inc = data.$inc;

      if ($push) {
        for (const [k, v] of Object.entries($push)) {
          const dbKey = camelToSnake(k);
          const val = v.$each ? v.$each : [v];
          await query(`UPDATE ${tableName} SET ${dbKey} = array_cat(COALESCE(${dbKey}, '{}'), $1) WHERE id = $2`, [val, id]);
        }
      }
      if ($inc) {
        for (const [k, v] of Object.entries($inc)) {
          const dbKey = camelToSnake(k);
          await query(`UPDATE ${tableName} SET ${dbKey} = COALESCE(${dbKey}, 0) + $1 WHERE id = $2`, [v, id]);
        }
      }
      if (Object.keys($set).length > 0) {
        const transformed = transformForDB($set);
        delete transformed.id; delete transformed._id;
        const sets = Object.keys(transformed).map((c, i) => `${c} = $${i + 1}`);
        const vals = [...Object.values(transformed), id];
        await query(`UPDATE ${tableName} SET ${sets.join(', ')} WHERE id = $${vals.length}`, vals);
      }
      const row = await this.findById(id);
      return row;
    },

    async findByIdAndDelete(id) {
      const row = await this.findById(id);
      await query(`DELETE FROM ${tableName} WHERE id = $1`, [id]);
      return row;
    },

    async deleteOne(filter) {
      if (filter._id || filter.id) return this.findByIdAndDelete(filter._id || filter.id);
      const res = await this.find(filter, null, { limit: 1 });
      if (res[0]) await query(`DELETE FROM ${tableName} WHERE id = $1`, [res[0].id]);
    },

    async countDocuments(filter = {}) {
      let sql = `SELECT COUNT(*) as count FROM ${tableName}`;
      const values = []; const where = [];
      for (const [k, v] of Object.entries(filter || {})) {
        const dbKey = camelToSnake(k);
        if (v && typeof v === 'object' && v.$in) { where.push(`${dbKey} = ANY($${values.length + 1})`); values.push(v.$in); }
        else { where.push(`${dbKey} = $${values.length + 1}`); values.push(v); }
      }
      if (where.length) sql += ' WHERE ' + where.join(' AND ');
      const res = await query(sql, values);
      return parseInt(res.rows[0].count);
    },

    async updateMany(filter, data) {
      const $set = data.$set || data;
      const transformed = transformForDB($set);
      const sets = Object.keys(transformed).map((c, i) => `${c} = $${i + 1}`);
      const vals = [...Object.values(transformed)];
      let sql = `UPDATE ${tableName} SET ${sets.join(', ')}`;
      const where = [];
      for (const [k, v] of Object.entries(filter || {})) {
        vals.push(v);
        where.push(`${camelToSnake(k)} = $${vals.length}`);
      }
      if (where.length) sql += ' WHERE ' + where.join(' AND ');
      await query(sql, vals);
    }
  };
}

module.exports = { initPool, query, createModel, wrapRow };
