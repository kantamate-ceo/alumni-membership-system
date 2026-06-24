require('dotenv').config();
const app = require('./app');
const { initializeDatabase } = require('./config/database');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    initializeDatabase();
    await seedDefaultData();

    app.listen(PORT, () => {
      logger.info(`Alumni Membership System backend running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (err) {
    logger.error('Failed to start server', { error: err.message, stack: err.stack });
    process.exit(1);
  }
};

const seedDefaultData = async () => {
  const { getDb } = require('./config/database');
  const { generateId, hashPassword } = require('./utils/hashers');
  const db = getDb();

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@alumni.rsu.ac.th';
  const existingAdmin = db.prepare('SELECT id FROM members WHERE email = ?').get(adminEmail);

  if (!existingAdmin) {
    const { v4: uuidv4 } = require('uuid');
    const adminId = uuidv4();
    const passwordHash = await hashPassword(process.env.ADMIN_INITIAL_PASSWORD || 'Admin123!');
    db.prepare(`
      INSERT INTO members (id, email, password_hash, full_name, phone, graduation_year, status, role)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(adminId, adminEmail, passwordHash, 'System Administrator', '+66000000000', 2000, 'active', 'admin');
    logger.info('Admin account created', { email: adminEmail });
  }

  const productCount = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
  if (productCount === 0) {
    const { v4: uuidv4 } = require('uuid');
    const sampleProducts = [
      { name: 'Class Reunion T-Shirt', sku: 'ARCH-TSHIRT-2026', price: 450, stock: 150, description: 'Limited edition architect reunion wear' },
      { name: 'Yearbook 2025', sku: 'ARCH-YB-2025', price: 650, stock: 75, description: 'Faculty of Architecture yearbook' },
      { name: 'Membership Pin', sku: 'ARCH-PIN-MEMBER', price: 200, stock: 300, description: 'Official membership pin' },
      { name: 'Architecture Portfolio Book', sku: 'ARCH-PORT-2025', price: 850, stock: 50, description: 'Curated works from RSU Architecture graduates' },
      { name: 'Alumni Cap', sku: 'ARCH-CAP-2026', price: 350, stock: 8, description: 'Official alumni baseball cap (limited stock)' },
    ];

    const stmt = db.prepare(`
      INSERT INTO products (id, name, sku, price, stock, description) VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const p of sampleProducts) {
      stmt.run(uuidv4(), p.name, p.sku, p.price, p.stock, p.description);
    }
    logger.info('Sample products seeded');
  }
};

start();
