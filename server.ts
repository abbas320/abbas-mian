import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";

const app = express();
const PORT = 3000;
const db = new Database("pharmacy.db");
db.pragma('foreign_keys = ON');

// Initialize Database Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS medicines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT,
    description TEXT,
    price REAL NOT NULL,
    stock_quantity INTEGER DEFAULT 0,
    expiry_date DATE,
    supplier_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact_person TEXT,
    phone TEXT,
    email TEXT,
    address TEXT
  );

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    address TEXT
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER,
    total_amount REAL NOT NULL,
    tax REAL DEFAULT 0,
    discount REAL DEFAULT 0,
    payment_status TEXT DEFAULT 'Paid',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS invoice_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id INTEGER,
    medicine_id INTEGER,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    subtotal REAL NOT NULL,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id),
    FOREIGN KEY (medicine_id) REFERENCES medicines(id)
  );
`);

// Migration: Ensure customers table has 'address' instead of 'email'
const tableInfo = db.prepare("PRAGMA table_info(customers)").all() as any[];
const hasEmail = tableInfo.some(col => col.name === 'email');
const hasAddress = tableInfo.some(col => col.name === 'address');

if (hasEmail && !hasAddress) {
  console.log("Migrating customers table: renaming email to address...");
  db.exec("ALTER TABLE customers RENAME COLUMN email TO address");
} else if (!hasAddress) {
  console.log("Migrating customers table: adding address column...");
  db.exec("ALTER TABLE customers ADD COLUMN address TEXT");
}

// Seed Initial Data if empty
const seedData = () => {
  const medicineCount = db.prepare("SELECT COUNT(*) as count FROM medicines").get() as { count: number };
  if (medicineCount.count === 0) {
    console.log("Seeding initial data...");
    
    // Add Supplier
    const supplierInfo = db.prepare(`
      INSERT INTO suppliers (name, contact_person, phone, email, address)
      VALUES ('Global Pharma Co.', 'Alice Smith', '555-0123', 'contact@globalpharma.com', '123 Pharma Way, NJ')
    `).run();
    const supplierId = supplierInfo.lastInsertRowid;

    // Add Customer
    const customerInfo = db.prepare(`
      INSERT INTO customers (name, phone, address)
      VALUES ('John Doe', '555-9876', '123 Main St, New York, NY')
    `).run();
    const customerId = customerInfo.lastInsertRowid;

    // Add Medicines
    const med1Info = db.prepare(`
      INSERT INTO medicines (name, category, description, price, stock_quantity, expiry_date, supplier_id)
      VALUES ('Paracetamol 500mg', 'Analgesic', 'Pain reliever and fever reducer', 5.50, 100, '2027-12-31', ?)
    `).run(supplierId);
    const med1Id = med1Info.lastInsertRowid;

    db.prepare(`
      INSERT INTO medicines (name, category, description, price, stock_quantity, expiry_date, supplier_id)
      VALUES ('Amoxicillin 250mg', 'Antibiotic', 'Used to treat bacterial infections', 12.99, 45, '2026-06-15', ?)
    `).run(supplierId);

    // Add Initial Invoice
    const total = 11.00;
    const tax = 0;
    const finalTotal = total;
    
    const invoiceInfo = db.prepare(`
      INSERT INTO invoices (customer_id, total_amount, tax, discount)
      VALUES (?, ?, ?, 0)
    `).run(customerId, finalTotal, tax);
    const invoiceId = invoiceInfo.lastInsertRowid;

    db.prepare(`
      INSERT INTO invoice_items (invoice_id, medicine_id, quantity, unit_price, subtotal)
      VALUES (?, ?, 2, 5.50, 11.00)
    `).run(invoiceId, med1Id);

    // Update stock for the invoice
    db.prepare(`UPDATE medicines SET stock_quantity = stock_quantity - 2 WHERE id = ?`).run(med1Id);
    
    console.log("Seeding complete.");
  }
};

seedData();

app.use(express.json());

// --- API Routes ---

// Medicines
app.get("/api/medicines", (req, res) => {
  try {
    const medicines = db.prepare("SELECT * FROM medicines ORDER BY name ASC").all();
    res.json(medicines);
  } catch (error) {
    console.error("Error fetching medicines:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.post("/api/medicines", (req, res) => {
  try {
    const { name, category, description, price, stock_quantity, expiry_date, supplier_id } = req.body;
    const info = db.prepare(`
      INSERT INTO medicines (name, category, description, price, stock_quantity, expiry_date, supplier_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(name, category, description, price, stock_quantity, expiry_date, supplier_id);
    res.json({ id: info.lastInsertRowid });
  } catch (error) {
    console.error("Error adding medicine:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.put("/api/medicines/:id", (req, res) => {
  const { name, category, description, price, stock_quantity, expiry_date, supplier_id } = req.body;
  db.prepare(`
    UPDATE medicines 
    SET name = ?, category = ?, description = ?, price = ?, stock_quantity = ?, expiry_date = ?, supplier_id = ?
    WHERE id = ?
  `).run(name, category, description, price, stock_quantity, expiry_date, supplier_id, req.params.id);
  res.json({ success: true });
});

app.delete("/api/medicines/:id", (req, res) => {
  try {
    const transaction = db.transaction(() => {
      // Set medicine_id to NULL in invoice_items to preserve sales history
      db.prepare("UPDATE invoice_items SET medicine_id = NULL WHERE medicine_id = ?").run(req.params.id);
      db.prepare("DELETE FROM medicines WHERE id = ?").run(req.params.id);
    });
    transaction();
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting medicine:", error);
    res.status(500).json({ error: (error as Error).message });
  }
});

// Suppliers
app.get("/api/suppliers", (req, res) => {
  const suppliers = db.prepare("SELECT * FROM suppliers").all();
  res.json(suppliers);
});

app.post("/api/suppliers", (req, res) => {
  const { name, contact_person, phone, email, address } = req.body;
  const info = db.prepare(`
    INSERT INTO suppliers (name, contact_person, phone, email, address)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, contact_person, phone, email, address);
  res.json({ id: info.lastInsertRowid });
});

app.put("/api/suppliers/:id", (req, res) => {
  const { name, contact_person, phone, email, address } = req.body;
  db.prepare(`
    UPDATE suppliers 
    SET name = ?, contact_person = ?, phone = ?, email = ?, address = ?
    WHERE id = ?
  `).run(name, contact_person, phone, email, address, req.params.id);
  res.json({ success: true });
});

app.delete("/api/suppliers/:id", (req, res) => {
  try {
    const transaction = db.transaction(() => {
      // Set supplier_id to NULL in medicines to keep the medicine record
      db.prepare("UPDATE medicines SET supplier_id = NULL WHERE supplier_id = ?").run(req.params.id);
      db.prepare("DELETE FROM suppliers WHERE id = ?").run(req.params.id);
    });
    transaction();
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting supplier:", error);
    res.status(500).json({ error: (error as Error).message });
  }
});

// Customers
app.get("/api/customers", (req, res) => {
  try {
    const customers = db.prepare("SELECT * FROM customers").all();
    console.log(`Fetched ${customers.length} customers`);
    res.json(customers);
  } catch (error) {
    console.error("Error fetching customers:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.post("/api/customers", (req, res) => {
  const { name, phone, address } = req.body;
  const info = db.prepare(`
    INSERT INTO customers (name, phone, address)
    VALUES (?, ?, ?)
  `).run(name, phone, address);
  res.json({ id: info.lastInsertRowid });
});

app.put("/api/customers/:id", (req, res) => {
  const { name, phone, address } = req.body;
  db.prepare(`
    UPDATE customers 
    SET name = ?, phone = ?, address = ?
    WHERE id = ?
  `).run(name, phone, address, req.params.id);
  res.json({ success: true });
});

app.delete("/api/customers/:id", (req, res) => {
  try {
    const transaction = db.transaction(() => {
      // Set customer_id to NULL in invoices to preserve sales history
      db.prepare("UPDATE invoices SET customer_id = NULL WHERE customer_id = ?").run(req.params.id);
      db.prepare("DELETE FROM customers WHERE id = ?").run(req.params.id);
    });
    transaction();
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting customer:", error);
    res.status(500).json({ error: (error as Error).message });
  }
});

// Invoices (Billing)
app.get("/api/invoices", (req, res) => {
  const invoices = db.prepare(`
    SELECT i.*, c.name as customer_name 
    FROM invoices i 
    LEFT JOIN customers c ON i.customer_id = c.id 
    ORDER BY i.created_at DESC
  `).all();
  res.json(invoices);
});

app.get("/api/invoices/:id", (req, res) => {
  try {
    const invoice = db.prepare(`
      SELECT i.*, c.name as customer_name, c.phone as customer_phone, c.address as customer_address
      FROM invoices i 
      LEFT JOIN customers c ON i.customer_id = c.id 
      WHERE i.id = ?
    `).get(req.params.id) as any;

    if (!invoice) {
      return res.status(404).json({ error: "Invoice not found" });
    }

    const items = db.prepare(`
      SELECT ii.*, m.name as medicine_name 
      FROM invoice_items ii
      JOIN medicines m ON ii.medicine_id = m.id
      WHERE ii.invoice_id = ?
    `).all(req.params.id);

    res.json({ ...invoice, items });
  } catch (error) {
    console.error("Error fetching invoice details:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.post("/api/invoices", (req, res) => {
  const { customer_id, items, total_amount, tax, discount } = req.body;
  
  const transaction = db.transaction(() => {
    const invoiceInfo = db.prepare(`
      INSERT INTO invoices (customer_id, total_amount, tax, discount)
      VALUES (?, ?, ?, ?)
    `).run(customer_id, total_amount, tax, discount);
    
    const invoiceId = invoiceInfo.lastInsertRowid;
    
    for (const item of items) {
      db.prepare(`
        INSERT INTO invoice_items (invoice_id, medicine_id, quantity, unit_price, subtotal)
        VALUES (?, ?, ?, ?, ?)
      `).run(invoiceId, item.medicine_id, item.quantity, item.unit_price, item.subtotal);
      
      // Update stock
      db.prepare(`
        UPDATE medicines SET stock_quantity = stock_quantity - ? WHERE id = ?
      `).run(item.quantity, item.medicine_id);
    }
    
    return invoiceId;
  });
  
  try {
    const id = transaction();
    res.json({ id });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

app.delete("/api/invoices/:id", (req, res) => {
  try {
    const transaction = db.transaction(() => {
      // First, we should probably restore stock if we delete an invoice?
      // For simplicity in this pharmacy app, we'll just delete the invoice and its items.
      db.prepare("DELETE FROM invoice_items WHERE invoice_id = ?").run(req.params.id);
      db.prepare("DELETE FROM invoices WHERE id = ?").run(req.params.id);
    });
    transaction();
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting invoice:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Dashboard Stats
app.get("/api/stats", (req, res) => {
  const totalSales = db.prepare("SELECT SUM(total_amount) as total FROM invoices").get() as { total: number };
  const medicineCount = db.prepare("SELECT COUNT(*) as count FROM medicines").get() as { count: number };
  const lowStock = db.prepare("SELECT COUNT(*) as count FROM medicines WHERE stock_quantity < 10").get() as { count: number };
  const expiredSoon = db.prepare("SELECT COUNT(*) as count FROM medicines WHERE expiry_date < date('now', '+30 days')").get() as { count: number };
  
  res.json({
    totalSales: totalSales.total || 0,
    medicineCount: medicineCount.count,
    lowStock: lowStock.count,
    expiredSoon: expiredSoon.count
  });
});

// --- Vite Middleware ---
async function startServer() {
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
