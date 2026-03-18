const request = require('supertest');
const { expect } = require('chai');
// set test env before requiring server so server won't connect DB
process.env.NODE_ENV = 'test';
const app = require('../server');
const Admin = require('../models/Admin');
const bcrypt = require('bcryptjs');
const generateToken = require('../utils/generateToken');

describe('Auth API (mocked DB)', function() {
  // in-memory mock store
  const admins = [];

  before(async function() {
    // stub Admin model methods to avoid DB
    // create a helper to find by email
    Admin.findOne = async (query) => {
      return admins.find(a => a.email === query.email) || null;
    };
    Admin.create = async (data) => {
      const doc = { _id: 'mock-' + (admins.length + 1), ...data };
      admins.push(doc);
      return doc;
    };

    // seed admin
    const hashed = await bcrypt.hash('password123', 10);
    await Admin.create({ name: 'Test Admin', email: 'admin@eduai.local', password: hashed });
  });

  it('should fail login with wrong credentials', async function() {
    const res = await request(app).post('/api/auth/login').send({ email: 'nope@x.com', password: 'badpass' });
    expect(res.status).to.equal(401);
  });

  it('should login with seeded admin', async function() {
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@eduai.local', password: 'password123' });
    expect(res.status).to.equal(200);
    expect(res.body).to.have.property('token');
    expect(res.body).to.have.property('admin');
  });

  it('should reject student token on admin endpoint', async function() {
    const studentToken = generateToken({ userId: 'student-1', userType: 'student' });
    const res = await request(app).get('/api/admin').set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).to.equal(403);
  });
});
