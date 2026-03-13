import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

import multer from "multer";
import { v2 as cloudinary } from "cloudinary";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "public", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error("Only images (JPG, PNG, WEBP) are allowed"));
  },
});

// Configure Cloudinary (Optional)
const isCloudinaryConfigured = process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET;
if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
}

const db = new Database("ecoflow.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    name TEXT,
    bio TEXT,
    photo_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_id INTEGER,
    title TEXT,
    description TEXT,
    material TEXT,
    price REAL,
    category TEXT,
    image_url TEXT,
    impact_info TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(seller_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    buyer_id INTEGER,
    total_price REAL,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(buyer_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    product_id INTEGER,
    quantity INTEGER,
    price REAL,
    FOREIGN KEY(order_id) REFERENCES orders(id),
    FOREIGN KEY(product_id) REFERENCES products(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use("/uploads", express.static(path.join(__dirname, "public", "uploads")));

  // --- API Routes ---

  // Upload endpoint
  app.post("/api/upload", (req, res, next) => {
    upload.array("images", 5)(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        return res.status(400).json({ error: `Upload error: ${err.message}` });
      } else if (err) {
        return res.status(400).json({ error: err.message });
      }
      next();
    });
  }, async (req, res) => {
    try {
      const files = req.files as any[];
      if (!files || files.length === 0) {
        return res.status(400).json({ error: "No files selected for upload" });
      }

      console.log(`Processing ${files.length} files...`);

      if (isCloudinaryConfigured) {
        console.log("Uploading to Cloudinary...");
        const uploadPromises = files.map(file => 
          cloudinary.uploader.upload(file.path, { 
            folder: "ecoflow",
            resource_type: "auto"
          })
        );
        const results = await Promise.all(uploadPromises);
        const urls = results.map(result => result.secure_url);
        
        // Clean up local files
        files.forEach(file => {
          try { fs.unlinkSync(file.path); } catch (e) {}
        });
        
        return res.json({ urls });
      }

      // Local storage
      const urls = files.map(file => `/uploads/${file.filename}`);
      res.json({ urls });
    } catch (error: any) {
      console.error("Upload processing error:", error);
      res.status(500).json({ error: "Internal server error during image processing" });
    }
  });

  // User Profile Update
  app.patch("/api/users/:id", (req, res) => {
    const { photo_url, name, bio } = req.body;
    const updates = [];
    const params = [];
    if (photo_url !== undefined) { updates.push("photo_url = ?"); params.push(photo_url); }
    if (name !== undefined) { updates.push("name = ?"); params.push(name); }
    if (bio !== undefined) { updates.push("bio = ?"); params.push(bio); }
    
    if (updates.length === 0) return res.status(400).json({ error: "No fields to update" });
    
    params.push(req.params.id);
    db.prepare(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`).run(...params);
    res.json({ success: true });
  });

  // Auth (Simplified for demo)
  app.post("/api/auth/register", (req, res) => {
    const { email, password, name } = req.body;
    try {
      const info = db.prepare("INSERT INTO users (email, password, name) VALUES (?, ?, ?)").run(email, password, name);
      res.json({ id: info.lastInsertRowid, email, name });
    } catch (e) {
      res.status(400).json({ error: "User already exists" });
    }
  });

  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE email = ? AND password = ?").get(email, password);
    if (user) {
      res.json(user);
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  // Products
  app.get("/api/products", (req, res) => {
    const { category, search } = req.query;
    let query = "SELECT p.*, u.name as seller_name FROM products p JOIN users u ON p.seller_id = u.id";
    const params = [];

    if (category || search) {
      query += " WHERE";
      if (category) {
        query += " category = ?";
        params.push(category);
      }
      if (search) {
        if (category) query += " AND";
        query += " (title LIKE ? OR description LIKE ?)";
        params.push(`%${search}%`, `%${search}%`);
      }
    }
    
    query += " ORDER BY created_at DESC";
    const products = db.prepare(query).all(...params);
    res.json(products);
  });

  app.get("/api/products/:id", (req, res) => {
    const product = db.prepare("SELECT p.*, u.name as seller_name, u.bio as seller_bio FROM products p JOIN users u ON p.seller_id = u.id WHERE p.id = ?").get(req.params.id);
    if (product) res.json(product);
    else res.status(404).send("Not found");
  });

  app.post("/api/products", (req, res) => {
    const { seller_id, title, description, material, price, category, image_urls, impact_info } = req.body;
    const imageUrlsJson = JSON.stringify(image_urls || []);
    const info = db.prepare(`
      INSERT INTO products (seller_id, title, description, material, price, category, image_url, impact_info)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(seller_id, title, description, material, price, category, imageUrlsJson, impact_info);
    res.json({ id: info.lastInsertRowid });
  });

  // User Profile
  app.get("/api/users/:id", (req, res) => {
    const user = db.prepare("SELECT id, email, name, bio, photo_url FROM users WHERE id = ?").get(req.params.id);
    if (!user) return res.status(404).send("User not found");
    
    const products = db.prepare("SELECT * FROM products WHERE seller_id = ?").all(req.params.id);
    const purchases = db.prepare(`
      SELECT o.*, GROUP_CONCAT(p.title) as product_titles
      FROM orders o
      JOIN order_items oi ON o.id = oi.order_id
      JOIN products p ON oi.product_id = p.id
      WHERE o.buyer_id = ?
      GROUP BY o.id
    `).all(req.params.id);

    res.json({ ...user, products, purchases });
  });

  // Orders
  app.post("/api/orders", (req, res) => {
    const { buyer_id, items, total_price } = req.body;
    const transaction = db.transaction(() => {
      const orderInfo = db.prepare("INSERT INTO orders (buyer_id, total_price) VALUES (?, ?)").run(buyer_id, total_price);
      const orderId = orderInfo.lastInsertRowid;
      
      const insertItem = db.prepare("INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)");
      for (const item of items) {
        insertItem.run(orderId, item.id, item.quantity, item.price);
      }
      return orderId;
    });
    
    const orderId = transaction();
    res.json({ id: orderId });
  });

  // Seed data if empty
  const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number };
  if (userCount.count === 0) {
    db.prepare("INSERT INTO users (email, password, name, bio) VALUES (?, ?, ?, ?)").run(
      "admin@ecoflow.com", "password", "Eco Artisan", "Passionate about turning waste into wonder."
    );
    db.prepare("INSERT INTO products (seller_id, title, description, material, price, category, image_url, impact_info) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
      1, "Recycled PET Planter", "Beautiful hand-painted planter made from 2L PET bottles.", "PET Bottle", 15.99, "Utensils", "https://picsum.photos/seed/planter/400/300", "Made from 2 recycled PET bottles"
    );
    db.prepare("INSERT INTO products (seller_id, title, description, material, price, category, image_url, impact_info) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
      1, "Cardboard Desk Organizer", "Sturdy and stylish organizer for your workspace.", "Cardboard", 12.50, "Utensils", "https://picsum.photos/seed/organizer/400/300", "Made from 100% recycled cardboard"
    );
  }

  // --- Vite Middleware ---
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
