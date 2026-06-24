process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = ':memory:';
process.env.JWT_SECRET = 'test-secret-32-characters-long!!';

const request = require('supertest');
const app = require('../../backend/app');
const { initializeDatabase } = require('../../backend/config/database');

beforeAll(() => {
  initializeDatabase();
});

describe('Health Check', () => {
  test('GET /health returns 200', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('Products API', () => {
  test('GET /api/products returns product list', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.products)).toBe(true);
  });
});

describe('Member Registration', () => {
  test('POST /api/members/register with valid data', async () => {
    const res = await request(app).post('/api/members/register').send({
      email: 'test@example.com',
      fullName: 'Test User',
      phone: '+66812345678',
      graduationYear: 2020,
      password: 'Test1234',
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.memberId).toBeDefined();
  });

  test('POST /api/members/register rejects duplicate email', async () => {
    await request(app).post('/api/members/register').send({
      email: 'duplicate@example.com',
      fullName: 'First User',
      phone: '+66812345678',
      graduationYear: 2020,
      password: 'Test1234',
    });
    const res = await request(app).post('/api/members/register').send({
      email: 'duplicate@example.com',
      fullName: 'Second User',
      phone: '+66812345678',
      graduationYear: 2020,
      password: 'Test1234',
    });
    expect(res.status).toBe(409);
  });

  test('POST /api/members/register validates phone format', async () => {
    const res = await request(app).post('/api/members/register').send({
      email: 'test2@example.com',
      fullName: 'Test User',
      phone: '0812345678',
      graduationYear: 2020,
      password: 'Test1234',
    });
    expect(res.status).toBe(400);
  });
});
