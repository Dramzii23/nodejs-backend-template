const AuthService = require('../../services/authService');
const UserService = require('../../services/userService');
const databaseService = require('../../services/database');
const jwt = require('jsonwebtoken');
const config = require('../../config');

describe('Auth Service', () => {
  
  beforeAll(async () => {
    await UserService.initialize();
  });

  beforeEach(async () => {
    await databaseService.clearDatabase();
  });

  describe('Generación y verificación de tokens', () => {
    const testUser = {
      id: 'test-user-123',
      name: 'Juan Pérez',
      email: 'juan@test.com'
    };

    test('debe generar token JWT correctamente', () => {
      const token = AuthService.generateToken(testUser);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // Header.Payload.Signature
    });

    test('debe verificar token válido correctamente', () => {
      const token = AuthService.generateToken(testUser);
      const decoded = AuthService.verifyToken(token);
      
      expect(decoded.id).toBe(testUser.id);
      expect(decoded.email).toBe(testUser.email);
      expect(decoded.name).toBe(testUser.name);
      expect(decoded.iat).toBeDefined();
      expect(decoded.exp).toBeDefined();
    });

    test('debe rechazar token inválido', () => {
      const invalidToken = 'token.invalido.aqui';
      
      expect(() => AuthService.verifyToken(invalidToken)).toThrow('Token inválido');
    });

    test('debe rechazar token expirado', () => {
      // Crear token que ya esté expirado (timestamp en el pasado)
      const pastTime = Math.floor(Date.now() / 1000) - 3600; // 1 hora atrás
      const expiredToken = jwt.sign(
        { 
          id: testUser.id, 
          email: testUser.email,
          exp: pastTime
        },
        config.jwt.secret
      );
      
      expect(() => AuthService.verifyToken(expiredToken)).toThrow('Token expirado');
    });

    test('debe validar formato de token correctamente', () => {
      const validToken = AuthService.generateToken(testUser);
      const invalidFormats = [
        '',
        'invalid',
        'invalid.token',
        'invalid.token.format.extra',
        null,
        undefined,
        123
      ];

      expect(AuthService.isValidTokenFormat(validToken)).toBe(true);
      
      invalidFormats.forEach(format => {
        expect(AuthService.isValidTokenFormat(format)).toBe(false);
      });
    });
  });

  describe('Registro de usuarios', () => {
    const validUserData = {
      name: 'Juan Pérez',
      email: 'juan@test.com',
      password: 'MiPassword123!'
    };

    test('debe registrar usuario y generar token', async () => {
      const result = await AuthService.register(validUserData);
      
      expect(result.success).toBe(true);
      expect(result.message).toBe('Usuario registrado exitosamente');
      expect(result.data.user).toBeDefined();
      expect(result.data.token).toBeDefined();
      expect(result.data.expiresIn).toBe(config.jwt.expiresIn);
      
      // Verificar que el token es válido
      const decoded = AuthService.verifyToken(result.data.token);
      expect(decoded.email).toBe(validUserData.email);
    });

    test('debe rechazar registro con datos inválidos', async () => {
      const invalidData = {
        name: 'J',
        email: 'email-invalido',
        password: '123'
      };

      await expect(AuthService.register(invalidData)).rejects.toThrow('Datos de usuario inválidos');
    });

    test('debe rechazar registro con email duplicado', async () => {
      await AuthService.register(validUserData);
      
      await expect(AuthService.register({
        ...validUserData,
        name: 'Otro Usuario'
      })).rejects.toThrow('El email ya está registrado');
    });
  });

  describe('Login de usuarios', () => {
    const userData = {
      name: 'Juan Pérez',
      email: 'juan@test.com',
      password: 'MiPassword123!'
    };

    beforeEach(async () => {
      await AuthService.register(userData);
    });

    test('debe hacer login correctamente con credenciales válidas', async () => {
      const result = await AuthService.login(userData.email, userData.password);
      
      expect(result.success).toBe(true);
      expect(result.message).toBe('Login exitoso');
      expect(result.data.user).toBeDefined();
      expect(result.data.token).toBeDefined();
      expect(result.data.expiresIn).toBe(config.jwt.expiresIn);
      
      // Verificar que el token es válido
      const decoded = AuthService.verifyToken(result.data.token);
      expect(decoded.email).toBe(userData.email);
    });

    test('debe rechazar login con contraseña incorrecta', async () => {
      await expect(AuthService.login(userData.email, 'password-incorrecto'))
        .rejects.toThrow('Credenciales inválidas');
    });

    test('debe rechazar login con email inexistente', async () => {
      await expect(AuthService.login('noexiste@test.com', userData.password))
        .rejects.toThrow('Credenciales inválidas');
    });
  });

  describe('Usuario actual', () => {
    let userToken;
    let userId;

    beforeEach(async () => {
      const registerResult = await AuthService.register({
        name: 'Juan Pérez',
        email: 'juan@test.com',
        password: 'MiPassword123!'
      });
      userToken = registerResult.data.token;
      userId = registerResult.data.user.id;
    });

    test('debe obtener usuario actual con token válido', async () => {
      const result = await AuthService.getCurrentUser(userToken);
      
      expect(result.success).toBe(true);
      expect(result.message).toBe('Usuario obtenido exitosamente');
      expect(result.data.user.id).toBe(userId);
      expect(result.data.user.email).toBe('juan@test.com');
    });

    test('debe rechazar token inválido', async () => {
      await expect(AuthService.getCurrentUser('token.invalido.aqui'))
        .rejects.toThrow('Token inválido');
    });

    test('debe manejar usuario eliminado', async () => {
      // Eliminar usuario
      await UserService.deleteUser(userId);
      
      await expect(AuthService.getCurrentUser(userToken))
        .rejects.toThrow('Usuario no encontrado');
    });
  });

  describe('Utilidades de token', () => {
    const testUser = {
      id: 'test-user-123',
      name: 'Juan Pérez',
      email: 'juan@test.com'
    };

    test('debe extraer token del header Authorization', () => {
      const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.signature';
      const authHeader = `Bearer ${token}`;
      
      const extracted = AuthService.extractTokenFromHeader(authHeader);
      expect(extracted).toBe(token);
    });

    test('debe retornar null para header inválido', () => {
      const invalidHeaders = [
        '',
        'InvalidFormat token',
        'Bearer',
        'Bearer token extra',
        null,
        undefined
      ];

      invalidHeaders.forEach(header => {
        expect(AuthService.extractTokenFromHeader(header)).toBeNull();
      });
    });

    test('debe decodificar token sin verificar', () => {
      const token = AuthService.generateToken(testUser);
      const decoded = AuthService.decodeToken(token);
      
      expect(decoded.id).toBe(testUser.id);
      expect(decoded.email).toBe(testUser.email);
    });

    test('debe detectar token expirado', () => {
      // Crear token que ya esté expirado (timestamp en el pasado)
      const pastTime = Math.floor(Date.now() / 1000) - 3600; // 1 hora atrás
      const expiredToken = jwt.sign(
        { 
          id: testUser.id, 
          email: testUser.email,
          exp: pastTime
        },
        config.jwt.secret
      );
      
      expect(AuthService.isTokenExpired(expiredToken)).toBe(true);
    });

    test('debe calcular tiempo restante del token', () => {
      const token = AuthService.generateToken(testUser);
      const timeRemaining = AuthService.getTokenTimeRemaining(token);
      
      // Debe ser aproximadamente 24 horas (86400 segundos)
      expect(timeRemaining).toBeGreaterThan(86000);
      expect(timeRemaining).toBeLessThanOrEqual(86400);
    });
  });

  describe('Refresh token', () => {
    let userToken;
    let userId;

    beforeEach(async () => {
      const registerResult = await AuthService.register({
        name: 'Juan Pérez',
        email: 'juan@test.com',
        password: 'MiPassword123!'
      });
      userToken = registerResult.data.token;
      userId = registerResult.data.user.id;
    });

    test('debe refrescar token válido', async () => {
      // Esperar un momento para asegurar que el timestamp sea diferente
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const result = await AuthService.refreshToken(userToken);
      
      expect(result.success).toBe(true);
      expect(result.message).toBe('Token refrescado exitosamente');
      expect(result.data.token).toBeDefined();
      expect(result.data.token).not.toBe(userToken); // Debe ser diferente
      
      // El nuevo token debe ser válido
      const decoded = AuthService.verifyToken(result.data.token);
      expect(decoded.id).toBe(userId);
    });

    test('debe rechazar refresh con token inválido', async () => {
      await expect(AuthService.refreshToken('token.invalido.aqui'))
        .rejects.toThrow('Token inválido');
    });
  });
});