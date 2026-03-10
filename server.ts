import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("retail_demand.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT,
    product_id TEXT,
    store_id TEXT,
    sales INTEGER,
    promotion INTEGER,
    holiday INTEGER,
    season TEXT,
    price REAL,
    customer_trend REAL
  )
`);

// Seed Data Generator
function seedData() {
  const rowCount = db.prepare("SELECT COUNT(*) as count FROM sales").get() as { count: number };
  if (rowCount.count > 0) return;

  console.log("Seeding synthetic retail data...");
  const products = ["P001", "P002", "P003"];
  const stores = ["S01", "S02"];
  const seasons = ["Spring", "Summer", "Autumn", "Winter"];
  
  const insert = db.prepare(`
    INSERT INTO sales (date, product_id, store_id, sales, promotion, holiday, season, price, customer_trend)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const startDate = new Date("2024-01-01");
  for (let i = 0; i < 400; i++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + i);
    const dateStr = currentDate.toISOString().split("T")[0];
    
    const month = currentDate.getMonth();
    let season = seasons[Math.floor(month / 3) % 4];
    
    products.forEach(pid => {
      stores.forEach(sid => {
        // Base sales
        let baseSales = pid === "P001" ? 50 : pid === "P002" ? 30 : 80;
        
        // Seasonal effect
        if (season === "Winter") baseSales *= 1.5;
        if (season === "Summer") baseSales *= 1.2;
        
        // Promotion effect
        const isPromo = Math.random() > 0.8 ? 1 : 0;
        if (isPromo) baseSales *= 1.4;
        
        // Holiday effect
        const isHoliday = (month === 11 && currentDate.getDate() > 20) || (month === 0 && currentDate.getDate() < 5) ? 1 : 0;
        if (isHoliday) baseSales *= 2.0;
        
        // Random noise
        const sales = Math.floor(baseSales + (Math.random() - 0.5) * 10);
        const price = pid === "P001" ? 19.99 : pid === "P002" ? 29.99 : 9.99;
        const trend = 0.5 + Math.random() * 0.5;

        insert.run(dateStr, pid, sid, sales, isPromo, isHoliday, season, price, trend);
      });
    });
  }
  console.log("Seeding complete.");
}

seedData();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/sales", (req, res) => {
    const { product_id } = req.query;
    let query = "SELECT * FROM sales";
    let params = [];
    
    if (product_id) {
      query += " WHERE product_id = ?";
      params.push(product_id);
    }
    
    query += " ORDER BY date ASC";
    const data = db.prepare(query).all(...params);
    res.json(data);
  });

  app.get("/api/products", (req, res) => {
    const products = db.prepare("SELECT DISTINCT product_id FROM sales").all();
    res.json(products);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
