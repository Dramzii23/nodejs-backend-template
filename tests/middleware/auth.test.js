const request = require('supertest');
const express = require('express');
const AuthService = require('../../services/authService');
const UserService = require('../../services/userService');
const databaseService = require('../../services/database');
const { 
  authenticate, 
  optionalAuth, 
  requireOwnership,
  autoRefreshToken,
  logUserActivity 
} = require('../../middleware/auth');

describe('Auth Middleware', () => {
  let app;
  let testUser;
  let validToken;

  beforeAll(async () => {
    await UserService.initialize();
  });

  beforeEach(async () => {
    // Limpiar base de datos antes de cada test
    await databaseService.clearDatabase();
    
    // Crear usuario de prueba para cada test
    const registerResult = await AuthService.register({
      name: 'Juan Pérez',
      email: 'juan@test.com',
      password: 'MiPassword123!'
    });
    
    testUser = registerResult.data.user;
    validToken = registerResult.data.token;
    
    // Crear nueva app Express para cada test
    app = express();
    app.use(express.json());
  });

  describe('authenticate middleware', () => {
    beforeEach(() => {
      // Ruta protegida de prueba
      app.get('/protected', authenticate, (req, res) => {
        res.json({
          success: true,
          message: 'Acceso autorizado',
          user: req.user
        });
      });
    });

    test('debe permitir acceso con token válido', async () => {
      const response = await request(app)
        .get('/protected')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.user.id).toBe(testUser.id);
      expect(response.body.user.email).toBe(testUser.email);
    });

    test('debe rechazar acceso sin token', async () => {
      const response = await request(app)
        .get('/protected');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Token de acceso requerido');
      expect(response.body.error.type).toBe('MISSING_TOKEN');
    });

    test('debe rechazar token con formato inválido', async () => {
      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer token-invalido');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Formato de token inválido');
      expect(response.body.error.type).toBe('INVALID_TOKEN_FORMAT');
    });

    test('debe rechazar token expirado', async () => {
      // Crear token expirado
      const jwt = require('jsonwebtoken');
      const config = require('../../config');
      const pastTime = Math.floor(Date.now() / 1000) - 3600;
      const expiredToken = jwt.sign(
        { 
          id: testUser.id, 
          email: testUser.email,
          name: testUser.name,
          iat: pastTime - 3600,
          exp: pastTime
        },
        config.jwt.secret,
        {
          issuer: 'mobile-app-backend',
          audience: 'mobile-app-clients'
        }
      );

      const response = await request(app)
        .get('/protected')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Token expirado');
      expect(response.body.error.type).toBe('TOKEN_EXPIRED');
    });

    test('debe rechazar header Authorization con formato incorrecto', async () => {
      const response = await request(app)
        .get('/protected')
        .set('Authorization', `InvalidFormat ${validToken}`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Token de acceso requerido');
    });
  });

  describe('optionalAuth middleware', () => {
    beforeEach(() => {
      // Ruta con autenticación opcional
      app.get('/optional', optionalAuth, (req, res) => {
        res.json({
          success: true,
          message: 'Acceso permitido',
          user: req.user,
          authenticated: req.user !== null
        });
      });
    });

    test('debe permitir acceso con token válido', async () => {
      const response = await request(app)
        .get('/optional')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.authenticated).toBe(true);
      expect(response.body.user.id).toBe(testUser.id);
    });

    test('debe permitir acceso sin token', async () => {
      const response = await request(app)
        .get('/optional');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.authenticated).toBe(false);
      expect(response.body.user).toBeNull();
    });

    test('debe permitir acceso con token inválido', async () => {
      const response = await request(app)
        .get('/optional')
        .set('Authorization', 'Bearer token-invalido');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.authenticated).toBe(false);
      expect(response.body.user).toBeNull();
    });
  });

  describe('requireOwnership middleware', () => {
    beforeEach(() => {
      // Ruta que requiere ser propietario del recurso
      app.get('/users/:userId/profile', authenticate, requireOwnership, (req, res) => {
        res.json({
          success: true,
          message: 'Acceso autorizado al perfil',
          userId: req.params.userId
        });
      });
    });

    test('debe permitir acceso al propio perfil', async () => {
      const response = await request(app)
        .get(`/users/${testUser.id}/profile`)
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.userId).toBe(testUser.id);
    });

    test('debe rechazar acceso al perfil de otro usuario', async () => {
      const response = await request(app)
        .get('/users/otro-usuario-id/profile')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('No tienes permisos para acceder a este recurso');
      expect(response.body.error.type).toBe('INSUFFICIENT_PERMISSIONS');
    });

    test('debe rechazar si no hay autenticación', async () => {
      const response = await request(app)
        .get(`/users/${testUser.id}/profile`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Token de acceso requerido');
    });
  });

  describe('autoRefreshToken middleware', () => {
    beforeEach(() => {
      // Ruta con refresh automático
      app.get('/auto-refresh', authenticate, autoRefreshToken, (req, res) => {
        res.json({
          success: true,
          message: 'Respuesta con posible token refrescado'
        });
      });
    });

    test('debe funcionar normalmente con token válido no próximo a expirar', async () => {
      const response = await request(app)
        .get('/auto-refresh')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.headers['x-new-token']).toBeUndefined();
      expect(response.headers['x-token-refreshed']).toBeUndefined();
    });

    test('debe refrescar token próximo a expirar', async () => {
      // Crear token que expire en 30 minutos (menos de 1 hora)
      const jwt = require('jsonwebtoken');
      const config = require('../../config');
      const soonToExpire = Math.floor(Date.now() / 1000) + 1800; // 30 minutos
      const shortLivedToken = jwt.sign(
        { 
          id: testUser.id, 
          email: testUser.email,
          name: testUser.name,
          iat: Math.floor(Date.now() / 1000),
          exp: soonToExpire
        },
        config.jwt.secret,
        {
          issuer: 'mobile-app-backend',
          audience: 'mobile-app-clients'
        }
      );

      const response = await request(app)
        .get('/auto-refresh')
        .set('Authorization', `Bearer ${shortLivedToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.headers['x-new-token']).toBeDefined();
      expect(response.headers['x-token-refreshed']).toBe('true');
    });
  });

  describe('logUserActivity middleware', () => {
    let consoleSpy;

    beforeEach(() => {
      consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      
      // Ruta con logging de actividad
      app.get('/logged', authenticate, logUserActivity, (req, res) => {
        res.json({
          success: true,
          message: 'Actividad registrada'
        });
      });
    });

    afterEach(() => {
      if (consoleSpy) {
        consoleSpy.mockRestore();
      }
    });

    test('debe registrar actividad de usuario autenticado', async () => {
      const response = await request(app)
        .get('/logged')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining(`Usuario ${testUser.email} (${testUser.id}) accedió a GET /logged`)
      );
    });

    test('debe funcionar sin usuario autenticado', async () => {
      // Ruta sin autenticación requerida
      app.get('/logged-optional', optionalAuth, logUserActivity, (req, res) => {
        res.json({ success: true });
      });

      const response = await request(app)
        .get('/logged-optional');

      expect(response.status).toBe(200);
      expect(consoleSpy).not.toHaveBeenCalled();
    });
  });

  describe('Integración de middlewares', () => {
    test('debe funcionar con múltiples middlewares en cadena', async () => {
      app.get('/complex/:userId', 
        authenticate, 
        requireOwnership, 
        logUserActivity, 
        autoRefreshToken,
        (req, res) => {
          res.json({
            success: true,
            message: 'Todos los middlewares ejecutados correctamente',
            user: req.user
          });
        }
      );

      const response = await request(app)
        .get(`/complex/${testUser.id}`)
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.user.id).toBe(testUser.id);
    });
  });
});