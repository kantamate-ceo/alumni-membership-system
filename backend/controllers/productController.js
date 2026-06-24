const { getDb } = require('../config/database');
const { generateId } = require('../utils/hashers');
const { LOW_STOCK_THRESHOLD } = require('../utils/constants');

const getProducts = async (req, res, next) => {
  try {
    const db = getDb();
    const { available } = req.query;

    const where = available === 'true' ? 'WHERE active = 1 AND stock > 0' : 'WHERE active = 1';
    const products = db.prepare(`SELECT * FROM products ${where} ORDER BY name ASC`).all();

    const enriched = products.map(p => ({
      ...p,
      lowStock: p.stock > 0 && p.stock < LOW_STOCK_THRESHOLD,
      outOfStock: p.stock === 0,
    }));

    res.json({ success: true, products: enriched, total: enriched.length });
  } catch (err) {
    next(err);
  }
};

const getProduct = async (req, res, next) => {
  try {
    const db = getDb();
    const product = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
};

const createProduct = async (req, res, next) => {
  try {
    const { name, sku, price, stock, description, lineMyShopId } = req.body;
    const db = getDb();
    const id = generateId();
    db.prepare(`
      INSERT INTO products (id, name, sku, price, stock, description, line_my_shop_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, name, sku, price, stock || 0, description, lineMyShopId);

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    res.status(201).json({ success: true, product });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ success: false, error: 'SKU already exists' });
    }
    next(err);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const db = getDb();
    const { name, price, stock, description } = req.body;
    db.prepare(`
      UPDATE products SET name = COALESCE(?, name), price = COALESCE(?, price),
      stock = COALESCE(?, stock), description = COALESCE(?, description),
      updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(name, price, stock, description, req.params.id);

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProducts, getProduct, createProduct, updateProduct };
