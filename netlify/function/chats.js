const MAX_CHATS = 150;

function sanitizeStatus(status) {
  return status === 'Tidak Hadir' ? 'Tidak Hadir' : 'Hadir';
}

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    },
    body: JSON.stringify(body)
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return jsonResponse(204, {});
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return jsonResponse(500, { error: 'Missing Supabase environment variables' });
  }

  const baseEndpoint = `${supabaseUrl}/rest/v1/wedding_chats`;
  const headers = {
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
    'Content-Type': 'application/json'
  };

  try {
    if (event.httpMethod === 'GET') {
      const res = await fetch(
        `${baseEndpoint}?select=name,status,text,time&order=id.desc&limit=${MAX_CHATS}`,
        { headers }
      );
      if (!res.ok) return jsonResponse(res.status, { error: 'Failed to load chats' });
      const rows = await res.json();
      return jsonResponse(200, { chats: rows.reverse() });
    }

    if (event.httpMethod === 'POST') {
      const payload = JSON.parse(event.body || '{}');
      const name = String(payload.name || '').trim().slice(0, 60);
      const status = sanitizeStatus(payload.status);
      const text = String(payload.text || '').trim().slice(0, 400);
      const time = String(payload.time || 'Baru saja').trim().slice(0, 24) || 'Baru saja';

      if (!name || !text) {
        return jsonResponse(400, { error: 'Name and text are required' });
      }

      const insertRes = await fetch(baseEndpoint, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify([{ name, status, text, time }])
      });

      if (!insertRes.ok) return jsonResponse(insertRes.status, { error: 'Failed to save chat' });

      const listRes = await fetch(
        `${baseEndpoint}?select=name,status,text,time&order=id.desc&limit=${MAX_CHATS}`,
        { headers }
      );
      const rows = listRes.ok ? await listRes.json() : [];
      return jsonResponse(200, { chats: rows.reverse() });
    }

    return jsonResponse(405, { error: 'Method not allowed' });
  } catch (err) {
    return jsonResponse(500, { error: err.message || 'Server error' });
  }
};