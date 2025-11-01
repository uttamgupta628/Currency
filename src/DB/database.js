const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'currency_quotes.db');
const db = new sqlite3.Database(dbPath);

function setupDatabase() {
  db.serialize(() => {
    db.run(`
      CREATE TABLE IF NOT EXISTS quotes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        buy_price REAL NOT NULL,
        sell_price REAL NOT NULL,
        source TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    db.run(`
      CREATE INDEX IF NOT EXISTS idx_created_at ON quotes(created_at DESC)
    `);
  });
  
  console.log('Database initialized');
}

function saveQuotes(quotes) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare('INSERT INTO quotes (buy_price, sell_price, source) VALUES (?, ?, ?)');
    
    quotes.forEach(quote => {
      stmt.run(quote.buy_price, quote.sell_price, quote.source);
    });
    
    stmt.finalize(err => {
      if (err) reject(err);
      else resolve();
    });
  });
}
function getLatestQuotes() {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT buy_price, sell_price, source, created_at
      FROM quotes
      WHERE created_at > datetime('now', '-5 minutes')
      ORDER BY created_at DESC
      LIMIT 10
    `;
    
    db.all(query, [], (err, rows) => {
      if (err) {
        reject(err);
      } else {
        const latestBySource = {};
        rows.forEach(row => {
          if (!latestBySource[row.source]) {
            latestBySource[row.source] = {
              buy_price: row.buy_price,
              sell_price: row.sell_price,
              source: row.source
            };
          }
        });
        resolve(Object.values(latestBySource));
      }
    });
  });
}

function cleanOldQuotes() {
  db.run(`DELETE FROM quotes WHERE created_at < datetime('now', '-24 hours')`);
}

function closeDatabase() {
  db.close();
}

module.exports = {
  setupDatabase,
  saveQuotes,
  getLatestQuotes,
  cleanOldQuotes,
  closeDatabase
};