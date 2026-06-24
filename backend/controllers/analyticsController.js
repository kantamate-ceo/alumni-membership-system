const { getRevenueAnalytics, getInventoryAnalytics, getMemberAnalytics } = require('../services/analyticsService');

const getRevenue = async (req, res, next) => {
  try {
    const data = getRevenueAnalytics();
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
};

const getInventory = async (req, res, next) => {
  try {
    const data = getInventoryAnalytics();
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
};

const getMembers = async (req, res, next) => {
  try {
    const data = getMemberAnalytics();
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
};

module.exports = { getRevenue, getInventory, getMembers };
