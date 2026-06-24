const axios = require('axios');
const logger = require('../utils/logger');

const LINE_MY_SHOP_BASE_URL = process.env.LINE_MY_SHOP_BASE_URL || 'https://api.linemy.shop/v1';
const LINE_MY_SHOP_API_KEY = process.env.LINE_MY_SHOP_API_KEY || '';
const LINE_MY_SHOP_SHOP_ID = process.env.LINE_MY_SHOP_SHOP_ID || '';

const createLineMyShopClient = () => {
  const client = axios.create({
    baseURL: LINE_MY_SHOP_BASE_URL,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${LINE_MY_SHOP_API_KEY}`,
      'X-Shop-ID': LINE_MY_SHOP_SHOP_ID,
    },
    timeout: 10000,
  });

  client.interceptors.request.use((config) => {
    logger.debug(`Line My Shop API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      logger.error('Line My Shop API Error', {
        status: error.response?.status,
        data: error.response?.data,
        url: error.config?.url,
      });
      throw error;
    }
  );

  return client;
};

module.exports = { createLineMyShopClient };
