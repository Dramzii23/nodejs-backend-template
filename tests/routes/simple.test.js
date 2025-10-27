const request = require('supertest');
const express = require('express');
const AuthController = require('../../controllers/authController');
const UserService = require('../../services/userService');
const databaseService = require('../../services/database');

describe('Simple Route Test', () => {
  let app;

  beforeAll(async () => {
    await UserService.initialize();
  });

  beforeEach(async () => {
    await databaseService.clearDatabase();
    
    // Crear app Express simple para test
    app = express();
    app.use(express.json());
    
    // Configurar rutas manualmente
    app.post('/api/auth/register', AuthController.register);
    app.get('/test', (req, res) => {
      res.json({ message: 'Test route working' });
    });
  });

  test('debe responder en ruta de test', async () => {
    const response = await request(app)
      .get('/test');

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Test route working');
  });

  test('debe registrar usuario en ruta manual', async () => {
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
});