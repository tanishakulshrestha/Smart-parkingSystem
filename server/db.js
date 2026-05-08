const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'database.db');

let _db = null; // raw sql.js Database instance

// ---- Persist DB to disk ----
function saveDb() {
  const data = _db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

// ---- Convert sql.js result to array of objects ----
function toObjects(result) {
  if (!result || !result.length) return [];
  const { columns, values } = result[0];
  return values.map(row =>
    Object.fromEntries(columns.map((col, i) => [col, row[i]]))
  );
}

// ---- Initialize DB and return API ----
async function initDb() {
  if (_db) return buildApi();

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    _db = new SQL.Database(fs.readFileSync(DB_PATH));
  } else {
    _db = new SQL.Database();
  }

  // Create tables
  _db.run(`
    CREATE TABLE IF NOT EXISTS slots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slot_number INTEGER NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'free'
    )
  `);

  _db.run(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slot_id INTEGER NOT NULL,
      user_name TEXT NOT NULL,
      vehicle_number TEXT NOT NULL,
      duration_hours INTEGER NOT NULL,
      fare REAL NOT NULL,
      booked_at TEXT NOT NULL
    )
  `);

  // Seed 20 slots if empty
  const res = _db.exec('SELECT COUNT(*) as c FROM slots');
  const count = res[0]?.values[0][0] ?? 0;

  if (count === 0) {
    for (let i = 1; i <= 20; i++) {
      _db.run('INSERT INTO slots (slot_number, status) VALUES (?, ?)', [i, 'free']);
    }
    console.log('✅ Pre-populated 20 parking slots.');
  }

  saveDb();
  return buildApi();
}

// ---- Build API wrapper ----
function buildApi() {
  return {
    /** Return all rows as array of objects */
    all(sql, params = []) {
      const res = _db.exec(sql, params);
      return toObjects(res);
    },

    /** Return first row as object, or undefined */
    get(sql, params = []) {
      return this.all(sql, params)[0];
    },

    /** Run a write query, returns { lastInsertRowid } */
    run(sql, params = []) {
      _db.run(sql, params);
      const r = _db.exec('SELECT last_insert_rowid()');
      const lastInsertRowid = r[0]?.values[0][0] ?? null;
      saveDb();
      return { lastInsertRowid };
    },

    /**
     * transaction(fn) — wraps fn() in BEGIN/COMMIT using raw _db calls
     * (bypasses our run() wrapper to avoid intermediate saveDb() calls)
     * Returns a function you call with args.
     */
    transaction(fn) {
      return (...args) => {
        _db.run('BEGIN');
        try {
          // Inside fn, use raw _db so we don't trigger saveDb on each step
          const result = fn(...args);
          _db.run('COMMIT');
          saveDb();
          return result;
        } catch (err) {
          try { _db.run('ROLLBACK'); } catch (_) {}
          throw err;
        }
      };
    },

    /**
     * runInTx(fn) — runs fn(rawDb) where rawDb exposes:
     *   run(sql, params) → { lastInsertRowid }
     *   get(sql, params) → object | undefined
     * Use this for code that needs lastInsertRowid inside a transaction.
     */
    runInTx(fn) {
      _db.run('BEGIN');
      try {
        const rawApi = {
          run(sql, params = []) {
            _db.run(sql, params);
            const r = _db.exec('SELECT last_insert_rowid()');
            return { lastInsertRowid: r[0]?.values[0][0] ?? null };
          },
          get(sql, params = []) {
            return toObjects(_db.exec(sql, params))[0];
          },
        };
        const result = fn(rawApi);
        _db.run('COMMIT');
        saveDb();
        return result;
      } catch (err) {
        try { _db.run('ROLLBACK'); } catch (_) {}
        throw err;
      }
    },
  };
}

module.exports = { initDb };
