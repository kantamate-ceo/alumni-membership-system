const { getDb } = require('../config/database');
const { generateId, generateOrderRef } = require('../utils/hashers');
const { ORDER_STATUS, ERROR_CODES, LOW_STOCK_THRESHOLD } = require('../utils/constants');
const { createError } = require('../middleware/errorHandler');
const memberService = require('../services/memberService');
const lineMyShopService = require('../services/lineMyShopService');
const emailService = require('../services/emailService');
const logger = require('../utils/logger');

const createOrder = async (req, res, next) => {
  try {
    const { items } = req.body;
    const memberId = req.user.userId;

    const member = memberService.getMemberById(memberId);
    if (!member) throw createError('Member not found', 404, ERROR_CODES.MEMBER_NOT_FOUND);

    const db = getDb();
    const enrichedItems = [];
    let total = 0;

    for (const item of items) {
      const product = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(item.productId);
      if (!product) throw createError(`Product ${item.productId} not found`, 404, ERROR_CODES.PRODUCT_NOT_FOUND);
      if (product.stock < item.quantity) {
        throw createError(`Insufficient stock for ${product.name}`, 400, ERROR_CODES.INSUFFICIENT_STOCK,
          { product: product.name, available: product.stock, requested: item.quantity });
      }
      const subtotal = product.price * item.quantity;
      total += subtotal;
      enrichedItems.push({ ...product, quantity: item.quantity, subtotal });
    }

    const id = generateId();
    const orderRef = generateOrderRef();

    let lmsOrderId = null;
    let paymentUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/mock-payment?ref=${orderRef}`;

    try {
      const lmsItems = enrichedItems.map(i => ({
        name: i.name, sku: i.sku, price: i.price, quantity: i.quantity,
      }));
      const lmsResult = await lineMyShopService.createOrder({
        customerId: member.line_my_shop_customer_id,
        items: lmsItems,
        orderRef,
        metadata: { type: 'product_order', memberId },
      });
      lmsOrderId = lmsResult.orderId;
      if (lmsResult.paymentUrl) paymentUrl = lmsResult.paymentUrl;
    } catch (lmsErr) {
      logger.error('Line My Shop order creation failed', { error: lmsErr.message });
    }

    const transaction = db.transaction(() => {
      db.prepare(`
        INSERT INTO orders (id, order_ref, member_id, status, total, line_my_shop_order_id, idempotency_key)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(id, orderRef, memberId, ORDER_STATUS.PENDING, total, lmsOrderId, orderRef);

      for (const item of enrichedItems) {
        db.prepare(`
          INSERT INTO order_items (id, order_id, product_id, product_name, product_sku, quantity, unit_price, subtotal)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(generateId(), id, item.id, item.name, item.sku, item.quantity, item.price, item.subtotal);
      }
    });

    transaction();

    res.status(201).json({
      success: true,
      order: { id, orderRef, memberId, status: ORDER_STATUS.PENDING, total, items: enrichedItems },
      lineMyShopOrderId: lmsOrderId,
      paymentUrl,
    });
  } catch (err) {
    next(err);
  }
};

const handleWebhook = async (req, res, next) => {
  try {
    const { orderId, status, paymentMethod, event } = req.body;
    const lmsOrderId = orderId || req.body.lineMyShopOrderId;

    const db = getDb();
    const order = db.prepare(`
      SELECT o.*, m.email, m.full_name, m.id as member_id, m.line_my_shop_customer_id, m.status as member_status
      FROM orders o
      JOIN members m ON o.member_id = m.id
      WHERE o.line_my_shop_order_id = ? OR o.idempotency_key = ?
    `).get(lmsOrderId, req.idempotencyKey || lmsOrderId);

    if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
    if (order.status === ORDER_STATUS.PAID) return res.json({ success: true, message: 'Already processed' });

    if (['completed', 'paid', 'order.completed'].includes(status || event)) {
      const items = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`).all(order.id);

      const transaction = db.transaction(() => {
        db.prepare(`UPDATE orders SET status = ?, payment_method = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
          .run(ORDER_STATUS.PAID, paymentMethod || 'line_my_shop', order.id);

        for (const item of items) {
          db.prepare('UPDATE products SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            .run(item.quantity, item.product_id);

          const newStock = db.prepare('SELECT stock FROM products WHERE id = ?').get(item.product_id).stock;
          if (newStock < LOW_STOCK_THRESHOLD) {
            logger.warn('Low stock alert', { productId: item.product_id, stock: newStock });
          }
        }
      });

      transaction();

      try {
        const tag = `customer_${order.member_status}`;
        await lineMyShopService.addCustomerTag(order.line_my_shop_customer_id, tag);
      } catch (tagErr) {
        logger.error('Failed to add customer tag', { error: tagErr.message });
      }

      try {
        await emailService.sendOrderConfirmationEmail(
          { email: order.email, full_name: order.full_name },
          order, items
        );
      } catch (emailErr) {
        logger.error('Failed to send order confirmation email', { error: emailErr.message });
      }
    }

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

const updateOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { status, trackingInfo } = req.body;

    const db = getDb();
    const order = db.prepare(`
      SELECT o.*, m.email, m.full_name FROM orders o
      JOIN members m ON o.member_id = m.id WHERE o.id = ?
    `).get(orderId);

    if (!order) throw createError('Order not found', 404, ERROR_CODES.ORDER_NOT_FOUND);

    const allowedTransitions = {
      paid: ['shipped', 'cancelled'],
      shipped: ['delivered'],
      delivered: [],
      cancelled: [],
      pending_payment: ['cancelled'],
    };

    if (!allowedTransitions[order.status]?.includes(status)) {
      throw createError(`Cannot transition from ${order.status} to ${status}`, 400, ERROR_CODES.VALIDATION_ERROR);
    }

    const updates = { status };
    if (status === 'shipped') updates.shipped_at = new Date().toISOString();
    if (status === 'delivered') updates.delivered_at = new Date().toISOString();

    db.prepare(`
      UPDATE orders SET status = ?,
      shipped_at = COALESCE(?, shipped_at),
      delivered_at = COALESCE(?, delivered_at),
      updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(status, updates.shipped_at || null, updates.delivered_at || null, orderId);

    try {
      await lineMyShopService.updateOrderStatus(order.line_my_shop_order_id, status, trackingInfo);
    } catch (lmsErr) {
      logger.error('Failed to sync order status to Line My Shop', { error: lmsErr.message });
    }

    try {
      await emailService.sendOrderStatusEmail({ email: order.email, full_name: order.full_name }, { ...order, status });
    } catch (emailErr) {
      logger.error('Failed to send status email', { error: emailErr.message });
    }

    const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    res.json({ success: true, order: updatedOrder });
  } catch (err) {
    next(err);
  }
};

const getMemberOrders = async (req, res, next) => {
  try {
    const { memberId } = req.params;
    const db = getDb();
    const orders = db.prepare(`
      SELECT o.*, GROUP_CONCAT(oi.product_name || ' x' || oi.quantity, ', ') as items_summary
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.member_id = ?
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `).all(memberId);

    const enriched = orders.map(order => {
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
      return { ...order, items };
    });

    res.json({ success: true, orders: enriched, total: enriched.length });
  } catch (err) {
    next(err);
  }
};

const getOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const db = getDb();
    const order = db.prepare(`
      SELECT o.*, m.email, m.full_name
      FROM orders o
      JOIN members m ON o.member_id = m.id
      WHERE o.id = ?
    `).get(orderId);

    if (!order) throw createError('Order not found', 404, ERROR_CODES.ORDER_NOT_FOUND);

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
    res.json({ success: true, order: { ...order, items } });
  } catch (err) {
    next(err);
  }
};

module.exports = { createOrder, handleWebhook, updateOrder, getMemberOrders, getOrder };
