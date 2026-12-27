import pg from 'pg';

// Each invocation releases its connection back to Supabase's transaction pooler.
export async function withDatabase(env, work) {
  const raw = env.SUPABASE_DB_URL;
  if (!raw) throw new Error('缺少 SUPABASE_DB_URL');
  let url;
  try { url = new URL(raw); } catch { throw new Error('SUPABASE_DB_URL 格式无效'); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || url.search || !url.hostname) {
    throw new Error('请使用不带查询参数的 PostgreSQL 连接地址');
  }
  let ca = ((env.SUPABASE_DB_CA || '').trim() + (env.SUPABASE_DB_CA_2 || '').trim()).replaceAll('\\n', '\n');
  if (ca && /^[A-Za-z0-9+/]+=*$/.test(ca)) {
    ca = ['-----BEGIN CERTIFICATE-----', ...ca.match(/.{1,64}/g), '-----END CERTIFICATE-----'].join('\n');
  }
  const client = new pg.Client({
    connectionString: raw,
    ssl: { rejectUnauthorized: true, ...(ca ? { ca } : {}) },
    connectionTimeoutMillis: 5000,
    application_name: 'minigamehub',
  });
  try {
    await client.connect();
    return await work(client);
  } finally {
    await client.end();
  }
}
