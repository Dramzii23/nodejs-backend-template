const request = require('supertest');
const app = require('../../server');
const databaseService = require('../../services/database');
const UserService = require('../../services/userService');

describe('Auth Routes Integration', () => {

  beforeAll(async () => {
    await UserService.initialize();
  });

  beforeEach(async () => {
    await databaseService.clearDatabase();
  });

  describe('POST /api/auth/register', () => {
    test('debe registrar usuario correctamente', async () => {
      const userData = {
        name: 'Juan Pérez',
        email: 'juan@test.com',
        password: 'MiPassword123!'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(userData.email);
      expect(response.body.data.token).toBeDefined();
    });

    test('debe rechazar registro con email duplicado', async () => {
      const userData = {
        name: 'Juan Pérez',
        email: 'juan@test.com',
        password: 'MiPassword123!'
      };

      // Primer registro
      await request(app)
        .post('/api/auth/register')
        .send(userData);

      // Segundo registro con mismo email
      const response = await request(app)
        .post('/api/auth/register')
        .send({ ...userData, name: 'Otro Usuario' });

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
      expect(response.body.error.type).toBe('EMAIL_ALREADY_EXISTS');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Registrar usuario para tests de login
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Juan Pérez',
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });
    });

    test('debe hacer login correctamente', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe('juan@test.com');
      expect(response.body.data.token).toBeDefined();
    });

    test('debe rechazar credenciales incorrectas', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'juan@test.com',
          password: 'password-incorrecto'
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.type).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('GET /api/auth/me', () => {
    let userToken;

    beforeEach(async () => {
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Juan Pérez',
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });
      
      userToken = registerResponse.body.data.token;
    });

    test('debe obtener usuario actual con token válido', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe('juan@test.com');
    });

    test('debe rechazar acceso sin token', async () => {
      const response = await request(app)
        .get('/api/auth/me');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/auth/check-email', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Juan Pérez',
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });
    });

    test('debe verificar email disponible', async () => {
      const response = await request(app)
        .get('/api/auth/check-email')
        .query({ email: 'disponible@test.com' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.available).toBe(true);
    });

    test('debe verificar email ocupado', async () => {
      const response = await request(app)
        .get('/api/auth/check-email')
        .query({ email: 'juan@test.com' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.available).toBe(false);
    });
  });

  describe('Flujo completo de autenticación', () => {
    test('debe completar flujo registro -> login -> obtener usuario', async () => {
      const userData = {
        name: 'Juan Pérez',
        email: 'juan@test.com',
        password: 'MiPassword123!'
      };

      // 1. Registro
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send(userData);

      expect(registerResponse.status).toBe(201);
      const userId = registerResponse.body.data.user.id;

      // 2. Login
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: userData.email,
          password: userData.password
        });

      expect(loginResponse.status).toBe(200);
      const token = loginResponse.body.data.token;

      // 3. Obtener usuario actual
      const meResponse = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(meResponse.status).toBe(200);
      expect(meResponse.body.data.user.id).toBe(userId);
      expect(meResponse.body.data.user.email).toBe(userData.email);
    });
  });
});