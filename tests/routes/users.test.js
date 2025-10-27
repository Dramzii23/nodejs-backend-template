const request = require('supertest');
const app = require('../../server');
const databaseService = require('../../services/database');
const UserService = require('../../services/userService');

describe('Users Routes Integration', () => {

  beforeAll(async () => {
    await UserService.initialize();
  });

  beforeEach(async () => {
    await databaseService.clearDatabase();
  });

  describe('GET /api/users/profile', () => {
    let userToken;
    let userId;

    beforeEach(async () => {
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Juan Pérez',
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });
      
      userToken = registerResponse.body.data.token;
      userId = registerResponse.body.data.user.id;
    });

    test('debe obtener perfil del usuario actual', async () => {
      const response = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.id).toBe(userId);
      expect(response.body.data.user.email).toBe('juan@test.com');
    });

    test('debe rechazar acceso sin token', async () => {
      const response = await request(app)
        .get('/api/users/profile');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/users/profile', () => {
    let userToken;
    let userId;

    beforeEach(async () => {
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Juan Pérez',
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });
      
      userToken = registerResponse.body.data.token;
      userId = registerResponse.body.data.user.id;
    });

    test('debe actualizar perfil correctamente', async () => {
      const updateData = {
        name: 'Juan Carlos Pérez'
      };

      const response = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${userToken}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.name).toBe('Juan Carlos Pérez');
      expect(response.body.data.user.email).toBe('juan@test.com');
    });

    test('debe rechazar actualización sin datos', async () => {
      const response = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${userToken}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.type).toBe('NO_UPDATE_DATA');
    });

    test('debe rechazar datos inválidos', async () => {
      const response = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'J' }); // Muy corto

      expect(response.status).toBe(422);
      expect(response.body.success).toBe(false);
      expect(response.body.error.type).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/users/:userId/profile', () => {
    let userToken;
    let userId;

    beforeEach(async () => {
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Juan Pérez',
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });
      
      userToken = registerResponse.body.data.token;
      userId = registerResponse.body.data.user.id;
    });

    test('debe obtener perfil propio por ID', async () => {
      const response = await request(app)
        .get(`/api/users/${userId}/profile`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.id).toBe(userId);
    });

    test('debe rechazar acceso a perfil de otro usuario', async () => {
      const response = await request(app)
        .get('/api/users/otro-usuario-id/profile')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.type).toBe('INSUFFICIENT_PERMISSIONS');
    });
  });

  describe('PUT /api/users/:userId/profile', () => {
    let userToken;
    let userId;

    beforeEach(async () => {
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Juan Pérez',
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });
      
      userToken = registerResponse.body.data.token;
      userId = registerResponse.body.data.user.id;
    });

    test('debe actualizar perfil propio por ID', async () => {
      const response = await request(app)
        .put(`/api/users/${userId}/profile`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Juan Carlos Pérez' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.name).toBe('Juan Carlos Pérez');
    });

    test('debe rechazar actualización de perfil de otro usuario', async () => {
      const response = await request(app)
        .put('/api/users/otro-usuario-id/profile')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Nombre Actualizado' });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.type).toBe('INSUFFICIENT_PERMISSIONS');
    });
  });

  describe('DELETE /api/users/:userId', () => {
    let userToken;
    let userId;

    beforeEach(async () => {
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Juan Pérez',
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });
      
      userToken = registerResponse.body.data.token;
      userId = registerResponse.body.data.user.id;
    });

    test('debe eliminar cuenta propia', async () => {
      const response = await request(app)
        .delete(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Cuenta eliminada exitosamente');

      // Verificar que el usuario fue eliminado
      const checkResponse = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(checkResponse.status).toBe(404);
    });

    test('debe rechazar eliminación de cuenta de otro usuario', async () => {
      const response = await request(app)
        .delete('/api/users/otro-usuario-id')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.type).toBe('INSUFFICIENT_PERMISSIONS');
    });
  });

  describe('Flujo completo de gestión de perfil', () => {
    test('debe completar flujo: registro -> obtener perfil -> actualizar -> eliminar', async () => {
      // 1. Registro
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Juan Pérez',
          email: 'juan@test.com',
          password: 'MiPassword123!'
        });

      const token = registerResponse.body.data.token;
      const userId = registerResponse.body.data.user.id;

      // 2. Obtener perfil
      const profileResponse = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${token}`);

      expect(profileResponse.status).toBe(200);
      expect(profileResponse.body.data.user.name).toBe('Juan Pérez');

      // 3. Actualizar perfil
      const updateResponse = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Juan Carlos Pérez' });

      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.data.user.name).toBe('Juan Carlos Pérez');

      // 4. Eliminar cuenta
      const deleteResponse = await request(app)
        .delete(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(deleteResponse.status).toBe(200);

      // 5. Verificar que la cuenta fue eliminada
      const checkResponse = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${token}`);

      expect(checkResponse.status).toBe(404);
    });
  });
});