const { createLineMyShopClient } = require('../config/lineMyShop');
const logger = require('../utils/logger');

const isConfigured = () => !!process.env.LINE_MY_SHOP_API_KEY;

const createCustomer = async (member) => {
  if (!isConfigured()) {
    logger.warn('Line My Shop not configured, skipping createCustomer');
    return { customerId: `mock-customer-${member.id}` };
  }
  const client = createLineMyShopClient();
  const response = await client.post('/customers', {
    email: member.email,
    name: member.full_name,
    phone: member.phone,
    externalId: member.id,
  });
  return response.data;
};

const createOrder = async ({ customerId, items, orderRef, metadata = {} }) => {
  if (!isConfigured()) {
    logger.warn('Line My Shop not configured, skipping createOrder');
    return {
      orderId: `mock-order-${Date.now()}`,
      paymentUrl: `http://localhost:3000/mock-payment?ref=${orderRef}`,
    };
  }
  const client = createLineMyShopClient();
  const response = await client.post('/orders', {
    customerId,
    items,
    externalRef: orderRef,
    metadata,
  });
  return response.data;
};

const updateOrderStatus = async (lineMyShopOrderId, status, trackingInfo = null) => {
  if (!isConfigured()) {
    logger.warn('Line My Shop not configured, skipping updateOrderStatus');
    return { success: true };
  }
  const client = createLineMyShopClient();
  const payload = { status };
  if (trackingInfo) payload.tracking = trackingInfo;
  const response = await client.put(`/orders/${lineMyShopOrderId}`, payload);
  return response.data;
};

const addCustomerTag = async (lineMyShopCustomerId, tag) => {
  if (!isConfigured()) {
    logger.warn('Line My Shop not configured, skipping addCustomerTag', { tag });
    return { success: true };
  }
  const client = createLineMyShopClient();
  const response = await client.post(`/customers/${lineMyShopCustomerId}/tags`, { tag });
  return response.data;
};

const getOrderStatus = async (lineMyShopOrderId) => {
  if (!isConfigured()) {
    return { status: 'unknown', mock: true };
  }
  const client = createLineMyShopClient();
  const response = await client.get(`/orders/${lineMyShopOrderId}`);
  return response.data;
};

module.exports = {
  createCustomer,
  createOrder,
  updateOrderStatus,
  addCustomerTag,
  getOrderStatus,
};
