// Простой REST-клиент для Supabase (PostgREST)
const API = {
  async get(table, query) {
    const r = await fetch(`${CONFIG.url}/rest/v1/${table}?${query || ''}`, {
      headers: { apikey: CONFIG.key, Authorization: 'Bearer ' + CONFIG.key }
    });
    if (!r.ok) throw new Error(await this.errText(r));
    return r.json();
  },

  async post(table, data) {
    const r = await fetch(`${CONFIG.url}/rest/v1/${table}`, {
      method: 'POST',
      headers: {
        apikey: CONFIG.key, Authorization: 'Bearer ' + CONFIG.key,
        'Content-Type': 'application/json', Prefer: 'return=representation'
      },
      body: JSON.stringify(data)
    });
    if (!r.ok) throw new Error(await this.errText(r));
    return r.json();
  },

  async patch(table, filter, data) {
    const r = await fetch(`${CONFIG.url}/rest/v1/${table}?${filter}`, {
      method: 'PATCH',
      headers: {
        apikey: CONFIG.key, Authorization: 'Bearer ' + CONFIG.key,
        'Content-Type': 'application/json', Prefer: 'return=representation'
      },
      body: JSON.stringify(data)
    });
    if (!r.ok) throw new Error(await this.errText(r));
    return r.json();
  },

  async del(table, filter) {
    const r = await fetch(`${CONFIG.url}/rest/v1/${table}?${filter}`, {
      method: 'DELETE',
      headers: { apikey: CONFIG.key, Authorization: 'Bearer ' + CONFIG.key }
    });
    if (!r.ok) throw new Error(await this.errText(r));
    return true;
  },

  async errText(r) {
    try { const j = await r.json(); return j.message || ('HTTP ' + r.status); }
    catch (e) { return 'HTTP ' + r.status; }
  }
};
