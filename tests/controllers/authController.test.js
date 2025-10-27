const request = require('supertest');
const express = require('express');
const AuthController = require('../../controllers/authController');
const AuthService = require('../../services/authService');
const UserService = require('../../services/userService');
const databaseService = require('../../services/database');
const { authenticate } = require('../../middleware/auth');

describe('Auth Controller', () => {
  let app;

  beforeAll(async () => {
    await UserService.initialize();
  });

  beforeEach(async () => {
    // Limpiar base de datos antes de cada test
    await databaseService.clearDatabase();
    
    // Crear nueva app Express para cada test
    app = express();
    app.use(express.json());
    
    // Configurar rutas de prueba
    app.post('/auth/register', AuthController.register);
    app.post('/auth/login', AuthController.login);
    app.get('/auth/me', authenticate, AuthController.getCurrentUser);
    app.post('/auth/refresh', AuthController.refreshToken);
    app.post('/auth/logout', authenticate, AuthController.logout);
    app.get('/auth/check-email', AuthController.checkEmailAvailability);
    app.get('/auth/token-info', AuthController.getTokenInfo);
  });

  describe('POST /auth/register', () => {
    const validUserData = {
      name: 'Juan Pérez',
      email: 'juan@test.com',
      password: 'MiPassword123!'
    };

    test('debe registrar usuario correctamente', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send(validUserData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Usuario registrado exitosamente');
      expect(response.body.data.user).toBeDefined();
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.user.email).toBe(validUserData.email);
      expect(response.body.data.user).not.toHaveProperty('password');
    });

    test('debe rechazar registro sin campos requeridos', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Todos los campos son obligatorios');
      expect(response.body.error.type).toBe('MISSING_REQUIRED_FIELDS');
      expect(response.body.error.details).toBeDefined();
    });

    test('debe rechazar registro con datos inválidos', async () => {
      const invalidData = {
        name: 'J', // Muy corto
        email: 'email-invalido',
        password: '123' // Muy débil
      };

      const response = await request(app)
        .post('/auth/register')
        .send(invalidData);

      expect(response.status).toBe(422);
      expect(response.body.success).toBe(false);
      expect(response.body.error.type).toBe('VALIDATION_ERROR');
      expect(response.body.error.details).toBeDefined();
    });

    test('debe rechazar email duplicado', async () => {
      // Registrar primer usuario
      await request(app)
        .post('/auth/register')
        .send(validUserData);

      // Intentar registrar con mismo email
      const response = await request(app)
        .post('/auth/register')
        .send({
          ...validUserData,
          name: 'Otro Usuario'
        });

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
      expect(response.body.error.type).toBe('EMAIL_ALREADY_EXISTS');
    });
  });

  describe('POST /auth/login', () => {
    const userData = {
      name: 'Juan Pérez',
      email: 'juan@test.com',
      password: 'MiPassword123!'
    };

    beforeEach(async () => {
      // Registrar usuario para tests de login
      await request(app)
        .post('/auth/register')
        .send(userData);
    });

    test('debe hacer login correctamente', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: userData.email,
          password: userData.password
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Login exitoso');
      expect(response.body.data.user).toBeDefined();
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.user.email).toBe(userData.email);
    });

    test('debe rechazar login sin credenciales', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Email y contraseña son obligatorios');
      expect(response.body.error.type).toBe('MISSING_CREDENTIALS');
    });

    test('debe rechazar credenciales incorrectas', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: userData.email,
          password: 'password-incorrecto'
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Credenciales inválidas');
      expect(response.body.error.type).toBe('INVALID_CREDENTIALS');
    });

    test('debe rechazar email inexistente', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: 'noexiste@test.com',
          password: userData.password
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.type).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('GET /auth/me', () => {
    let userToken;
    let userId;

    beforeEach(async () => {
      // Registrar y obtener token
      const registerResponse = await request(app)
        .post('/auth/register')
        .send({
          name: 'Juan Pérez',
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });
      
      userToken = registerResponse.body.data.token;
      userId = registerResponse.body.data.user.id;
    });

    test('debe obtener usuario actual con token válido', async () => {
      const response = await request(app)
        .get('/auth/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Usuario obtenido exitosamente');
      expect(response.body.data.user.id).toBe(userId);
      expect(response.body.data.user.email).toBe('juan@test.com');
    });

    test('debe rechazar acceso sin token', async () => {
      const response = await request(app)
        .get('/auth/me');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Token de acceso requerido');
    });

    test('debe manejar usuario eliminado', async () => {
      // Eliminar usuario
      await UserService.deleteUser(userId);

      const response = await request(app)
        .get('/auth/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Usuario no encontrado');
      expect(response.body.error.type).toBe('USER_NOT_FOUND');
    });
  });

  describe('POST /auth/refresh', () => {
    let userToken;

    beforeEach(async () => {
      const registerResponse = await request(app)
        .post('/auth/register')
        .send({
          name: 'Juan Pérez',
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });
      
      userToken = registerResponse.body.data.token;
    });

    test('debe refrescar token válido', async () => {
      // Esperar un momento para que el timestamp sea diferente
      await new Promise(resolve => setTimeout(resolve, 1000));

      const response = await request(app)
        .post('/auth/refresh')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Token refrescado exitosamente');
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.token).not.toBe(userToken);
    });

    test('debe rechazar refresh sin token', async () => {
      const response = await request(app)
        .post('/auth/refresh');

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Token requerido para refresh');
      expect(response.body.error.type).toBe('MISSING_TOKEN');
    });
  });

  describe('POST /auth/logout', () => {
    let userToken;

    beforeEach(async () => {
      const registerResponse = await request(app)
        .post('/auth/register')
        .send({
          name: 'Juan Pérez',
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });
      
      userToken = registerResponse.body.data.token;
    });

    test('debe hacer logout correctamente', async () => {
      const response = await request(app)
        .post('/auth/logout')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Logout exitoso');
    });

    test('debe rechazar logout sin token', async () => {
      const response = await request(app)
        .post('/auth/logout');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Token de acceso requerido');
    });
  });

  describe('GET /auth/check-email', () => {
    beforeEach(async () => {
      // Registrar usuario para tests
      await request(app)
        .post('/auth/register')
        .send({
          name: 'Juan Pérez',
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });
    });

    test('debe verificar email disponible', async () => {
      const response = await request(app)
        .get('/auth/check-email')
        .query({ email: 'disponible@test.com' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.available).toBe(true);
      expect(response.body.data.exists).toBe(false);
    });

    test('debe verificar email ocupado', async () => {
      const response = await request(app)
        .get('/auth/check-email')
        .query({ email: 'juan@test.com' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.available).toBe(false);
      expect(response.body.data.exists).toBe(true);
    });

    test('debe rechazar verificación sin email', async () => {
      const response = await request(app)
        .get('/auth/check-email');

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Email es requerido');
      expect(response.body.error.type).toBe('MISSING_EMAIL');
    });
  });

  describe('GET /auth/token-info', () => {
    let userToken;

    beforeEach(async () => {
      const registerResponse = await request(app)
        .post('/auth/register')
        .send({
          name: 'Juan Pérez',
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });
      
      userToken = registerResponse.body.data.token;
    });

    test('debe obtener información del token', async () => {
      const response = await request(app)
        .get('/auth/token-info')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.userId).toBeDefined();
      expect(response.body.data.email).toBe('juan@test.com');
      expect(response.body.data.issuedAt).toBeDefined();
      expect(response.body.data.expiresAt).toBeDefined();
      expect(response.body.data.isExpired).toBe(false);
      expect(response.body.data.timeRemainingSeconds).toBeGreaterThan(0);
    });

    test('debe rechazar sin token', async () => {
      const response = await request(app)
        .get('/auth/token-info');

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Token requerido');
    });
  });
});