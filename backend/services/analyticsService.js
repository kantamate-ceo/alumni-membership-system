const { getDb } = require('../config/database');
const { LOW_STOCK_THRESHOLD } = require('../utils/constants');

const getRevenueAnalytics = () => {
  const db = getDb();

  const orderRevenue = db.prepare(`
    SELECT COALESCE(SUM(total), 0) as revenue, COUNT(*) as count
    FROM orders WHERE status IN ('paid', 'shipped', 'delivered')
  `).get();

  const subscriptionRevenue = db.prepare(`
    SELECT COALESCE(SUM(price), 0) as revenue, COUNT(*) as count
    FROM subscriptions WHERE status = 'active'
  `).get();

  const activeMembers = db.prepare(`SELECT COUNT(*) as count FROM members WHERE status = 'active'`).get();

  const avgOrderValue = orderRevenue.count > 0
    ? orderRevenue.revenue / orderRevenue.count
    : 0;

  const revenuePerMember = activeMembers.count > 0
    ? (orderRevenue.revenue + subscriptionRevenue.revenue) / activeMembers.count
    : 0;

  return {
    orderRevenue: orderRevenue.revenue,
    subscriptionRevenue: subscriptionRevenue.revenue,
    totalRevenue: orderRevenue.revenue + subscriptionRevenue.revenue,
    totalOrders: orderRevenue.count,
    totalSubscriptions: subscriptionRevenue.count,
    activeMembers: activeMembers.count,
    averageOrderValue: Math.round(avgOrderValue * 100) / 100,
    revenuePerActiveMember: Math.round(revenuePerMember * 100) / 100,
  };
};

const getInventoryAnalytics = () => {
  const db = getDb();

  const products = db.prepare(`
    SELECT p.id, p.name, p.sku, p.price, p.stock,
           COALESCE(SUM(oi.quantity), 0) as total_sold
    FROM products p
    LEFT JOIN order_items oi ON p.id = oi.product_id
    LEFT JOIN orders o ON oi.order_id = o.id AND o.status IN ('paid', 'shipped', 'delivered')
    WHERE p.active = 1
    GROUP BY p.id
    ORDER BY total_sold DESC
  `).all();

  const inventory = products.map(p => ({
    ...p,
    lowStock: p.stock > 0 && p.stock < LOW_STOCK_THRESHOLD,
    outOfStock: p.stock === 0,
  }));

  const totalUnits = inventory.reduce((s, p) => s + p.stock, 0);
  const totalValue = inventory.reduce((s, p) => s + p.price * p.stock, 0);

  return {
    products: inventory,
    totalUnits,
    totalValue: Math.round(totalValue * 100) / 100,
    lowStockItems: inventory.filter(p => p.lowStock).length,
    outOfStockItems: inventory.filter(p => p.outOfStock).length,
    bestSellers: inventory.slice(0, 5),
  };
};

const getMemberAnalytics = () => {
  const db = getDb();

  const totals = db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
      SUM(CASE WHEN status = 'pending_verification' THEN 1 ELSE 0 END) as pending
    FROM members
  `).get();

  const byGraduationYear = db.prepare(`
    SELECT graduation_year, COUNT(*) as count
    FROM members
    GROUP BY graduation_year
    ORDER BY graduation_year DESC
  `).all();

  const byStatus = db.prepare(`
    SELECT status, COUNT(*) as count FROM members GROUP BY status
  `).all();

  const bySubscriptionType = db.prepare(`
    SELECT s.plan_type, COUNT(DISTINCT s.member_id) as count
    FROM subscriptions s
    WHERE s.status = 'active'
    GROUP BY s.plan_type
  `).all();

  const subscriberCount = db.prepare(`
    SELECT COUNT(DISTINCT member_id) as count FROM subscriptions WHERE status = 'active'
  `).get();

  const conversionRate = totals.total > 0
    ? Math.round((totals.active / totals.total) * 10000) / 100
    : 0;

  const subscriptionAdoptionRate = totals.active > 0
    ? Math.round((subscriberCount.count / totals.active) * 10000) / 100
    : 0;

  return {
    total: totals.total,
    active: totals.active,
    pending: totals.pending,
    byGraduationYear,
    byStatus,
    bySubscriptionType,
    conversionRate,
    subscriptionAdoptionRate,
  };
};

module.exports = { getRevenueAnalytics, getInventoryAnalytics, getMemberAnalytics };
