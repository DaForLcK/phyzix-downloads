import 'dotenv/config';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const workerFile = resolve(root, 'dist/server/index.js');
if (!existsSync(workerFile)) {
  console.error('Сначала собери проект: pnpm build');
  process.exit(1);
}

const dataDir = resolve(root, 'data');
mkdirSync(dataDir, { recursive: true });
const database = new DatabaseSync(resolve(dataDir, 'phyzix.sqlite'));
database.exec('PRAGMA journal_mode = WAL');
database.exec('PRAGMA foreign_keys = ON');
database.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY NOT NULL)');

const migrationsDir = resolve(root, 'drizzle');
for (const file of readdirSync(migrationsDir).filter(name => name.endsWith('.sql')).sort()) {
  const applied = database.prepare('SELECT 1 FROM schema_migrations WHERE name = ?').get(file);
  if (applied) continue;
  const sql = readFileSync(join(migrationsDir, file), 'utf8');
  database.exec('BEGIN');
  try {
    database.exec(sql);
    database.prepare('INSERT INTO schema_migrations (name) VALUES (?)').run(file);
    database.exec('COMMIT');
    console.log(`Миграция применена: ${file}`);
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

class LocalStatement {
  constructor(sql, params = []) {
    this.sql = sql;
    this.params = params;
  }

  bind(...values) {
    return new LocalStatement(this.sql, values);
  }

  async first() {
    return database.prepare(this.sql).get(...this.params) ?? null;
  }

  async all() {
    return { results: database.prepare(this.sql).all(...this.params) };
  }

  async run() {
    const info = database.prepare(this.sql).run(...this.params);
    return { meta: { changes: Number(info.changes ?? 0) } };
  }
}

const localDB = {
  prepare(sql) {
    return new LocalStatement(sql);
  },
};

const env = {
  DB: localDB,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  GEMINI_MODEL: process.env.GEMINI_MODEL,
  LEARNING_SUPABASE_URL: process.env.LEARNING_SUPABASE_URL,
  LEARNING_SUPABASE_PUBLISHABLE_KEY: process.env.LEARNING_SUPABASE_PUBLISHABLE_KEY,
  LEARNING_SUPABASE_JWKS: process.env.LEARNING_SUPABASE_JWKS,
};

const { default: worker } = await import(pathToFileURL(workerFile).href);
const port = Number(process.env.PORT) || 8787;
const host = process.env.HOST || '127.0.0.1';
const publicOrigin = process.env.PUBLIC_ORIGIN?.trim().replace(/\/$/, '') || '';

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return Buffer.concat(chunks);
}

const server = createServer(async (request, response) => {
  try {
    const forwardedProto = String(request.headers['x-forwarded-proto'] || '').split(',')[0].trim();
    const origin = publicOrigin || `${forwardedProto || 'http'}://${request.headers.host || `localhost:${port}`}`;
    const url = new URL(request.url || '/', origin);
    const headers = new Headers();
    for (const [key, value] of Object.entries(request.headers)) {
      if (value === undefined) continue;
      if (Array.isArray(value)) value.forEach(item => headers.append(key, item));
      else headers.set(key, value);
    }
    const method = request.method || 'GET';
    const body = method === 'GET' || method === 'HEAD' ? undefined : await readBody(request);
    const workerRequest = new Request(url, {
      method,
      headers,
      ...(body && body.length ? { body } : {}),
    });
    const workerResponse = await worker.fetch(workerRequest, env);
    const responseHeaders = {};
    for (const [key, value] of workerResponse.headers) {
      if (key.toLowerCase() !== 'set-cookie') responseHeaders[key] = value;
    }
    const cookies = typeof workerResponse.headers.getSetCookie === 'function'
      ? workerResponse.headers.getSetCookie()
      : [];
    if (cookies.length) responseHeaders['set-cookie'] = cookies;
    response.writeHead(workerResponse.status, responseHeaders);
    if (method === 'HEAD') response.end();
    else response.end(Buffer.from(await workerResponse.arrayBuffer()));
  } catch (error) {
    console.error(error);
    response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Local server error');
  }
});

server.listen(port, host, () => {
  console.log(`PHYZIX local server: http://${host}:${port}`);
  console.log(`База: ${resolve(dataDir, 'phyzix.sqlite')}`);
  if (publicOrigin) console.log(`Публичный адрес: ${publicOrigin}`);
});

function shutdown() {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
