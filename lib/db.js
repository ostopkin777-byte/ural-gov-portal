/**
 * Слой доступа к БД через Supabase REST API (PostgREST).
 * Единый API: find / findById / findOne / create / updateById / deleteById / countDocuments
 * Работает поверх HTTPS (обходит блокировку TCP-порта 5432).
 */
const https = require('https');

let URL_ = process.env.SUPABASE_URL || '';
let KEY_ = process.env.SUPABASE_SERVICE_KEY || '';

function configure(url, key) {
  URL_ = (url || '').replace(/\/$/, '');
  KEY_ = key || '';
}

function initPool(connectionString) {
  // Совместимость со старым API: разбираем postgres://postgres.REF:KEY@host/... в REST-конфиг
  try {
    const m = /postgres(?:\.([a-z0-9]+))?:([^@]+)@([a-z0-9.-]+)(?:\.supabase\.co)?/.exec(connectionString || '');
    const ref = (connectionString.match(/postgres\.([a-z0-9]+):/) || [])[1]
             || (connectionString.match(/db\.([a-z0-9]+)\.supabase/) || [])[1];
    if (ref) {
      URL_ = 'https://' + ref + '.supabase.co';
      KEY_ = KEY_ || '';
    }
  } catch (e) {}
}

function camelToSnake(s) { return s.replace(/[A-Z]/g, l => '_' + l.toLowerCase()); }
function snakeToCamel(s) { return s.replace(/_([a-z])/g, (_, l) => l.toUpperCase()); }

function toDb(obj) { const r = {}; for (const [k, v] of Object.entries(obj || {})) { if (k === 'id') continue; r[camelToSnake(k)] = v; } return r; }
function fromDb(row) { if (!row) return null; const r = {}; for (const [k, v] of Object.entries(row)) r[snakeToCamel(k)] = v; return r; }

function request(method, path, body, extraHeaders) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const u = new URL(URL_ + path);
    const req = https.request({
      hostname: u.hostname, port: 443, path: u.pathname + u.search, method,
      headers: Object.assign({
        apikey: KEY_, Authorization: 'Bearer ' + KEY_,
        'Content-Type': 'application/json', Prefer: 'return=representation',
      }, extraHeaders || {}, data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
    }, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        let json = null; try { json = d ? JSON.parse(d) : null; } catch (e) {}
        if (res.statusCode >= 400) return reject(Object.assign(new Error((json && json.message) || ('HTTP ' + res.statusCode)), { status: res.statusCode, detail: d.slice(0, 300) }));
        resolve({ rows: Array.isArray(json) ? json : (json ? [json] : []), headers: res.headers });
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

const METHODS = {}; // модель -> объект с методами (getRoleInfo и т.п.)

function registerMethods(table, methods) { METHODS[table] = methods; }

function wrapRow(row, table) {
  if (!row) return null;
  const obj = fromDb(row);
  obj._id = obj.id;
  const m = table && METHODS[table];
  if (m) for (const k of Object.keys(m)) obj[k] = () => m[k](obj);
  return obj;
}

// Фильтр {col: value | { $in: [] }} -> PostgREST query
function buildQuery(filter) {
  const parts = [];
  for (const [k, v] of Object.entries(filter || {})) {
    if (v === undefined) continue;
    const c = camelToSnake(k);
    if (Array.isArray(v)) parts.push(`${c}=cs.{${v.join(',')}}`);
    else if (v && typeof v === 'object' && v.$in) parts.push(`${c}=in.(${v.$in.map(x => `"${x}"`).join(',')})`);
    else if (v === null) parts.push(`${c}=is.null`);
    else parts.push(`${c}=eq.${encodeURIComponent(v)}`);
  }
  return parts;
}

function createModel(table) {
  return {
    async find(filter = {}, _p, options = {}) {
      if (_p && typeof _p === 'object' && (_p.sort || _p.limit)) options = _p;
      const q = buildQuery(filter);
      if (options.sort) q.push('order=' + Object.entries(options.sort).map(([k, d]) => `${camelToSnake(k)}.${d === 1 ? 'asc' : 'desc'}`).join(','));
      if (options.limit) q.push('limit=' + parseInt(options.limit));
      if (options.skip || options.offset) q.push('offset=' + parseInt(options.skip || options.offset));
      const res = await request('GET', `/rest/v1/${table}?${q.join('&')}`);
      const rows = res.rows.map(r => wrapRow(r, table));
      rows.populate = async () => rows;
      return rows;
    },

    async findById(id) {
      if (!id) return null;
      const res = await request('GET', `/rest/v1/${table}?id=eq.${id}&limit=1`);
      return res.rows[0] ? wrapRow(res.rows[0], table) : null;
    },

    async findOne(filter = {}) {
      const q = buildQuery(filter); q.push('limit=1');
      const res = await request('GET', `/rest/v1/${table}?${q.join('&')}`);
      return res.rows[0] ? wrapRow(res.rows[0], table) : null;
    },

    async create(data) {
      const payload = Array.isArray(data) ? data.map(toDb) : toDb(data);
      const res = await request('POST', `/rest/v1/${table}`, payload);
      return Array.isArray(data) ? res.rows.map(r => wrapRow(r, table)) : wrapRow(res.rows[0], table);
    },

    async findByIdAndUpdate(id, data) {
      const $set = data.$set || (data.$inc || data.$push ? {} : data);
      const patch = toDb($set);
      // $inc: read-modify-write
      if (data.$inc) {
        const cur = await this.findById(id);
        if (cur) for (const [k, v] of Object.entries(data.$inc)) patch[camelToSnake(k)] = (parseInt(cur[k]) || 0) + v;
      }
      const res = await request('PATCH', `/rest/v1/${table}?id=eq.${id}`, patch);
      return res.rows[0] ? wrapRow(res.rows[0], table) : await this.findById(id);
    },

    async findByIdAndDelete(id) { const row = await this.findById(id);
      await request('DELETE', `/rest/v1/${table}?id=eq.${id}`);
      return row;
    },

    async countDocuments(filter = {}) {
      const q = buildQuery(filter);
      const res = await request('GET', `/rest/v1/${table}?${q.join('&')}&select=id`, null, { Prefer: 'count=exact' });
      const cr = res.headers['content-range'] || '';
      const m = /\/(\d+)$/.exec(cr);
      if (m) return parseInt(m[1]);
      return res.rows.length;
    },
  };
}

async function query() { return { rows: [] }; } // заглушка совместимости

module.exports = { initPool, configure, query, createModel, registerMethods, METHODS };


