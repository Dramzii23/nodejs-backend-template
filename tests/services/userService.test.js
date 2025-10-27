const UserService = require('../../services/userService');
const databaseService = require('../../services/database');

describe('User Service', () => {
  
  beforeAll(async () => {
    await UserService.initialize();
  });

  beforeEach(async () => {
    await databaseService.clearDatabase();
  });

  describe('Registro de usuarios', () => {
    const validUserData = {
      name: 'Juan Pérez',
      email: 'juan@test.com',
      password: 'MiPassword123!'
    };

    test('debe registrar usuario correctamente', async () => {
      const user = await UserService.registerUser(validUserData);
      
      expect(user).toHaveProperty('id');
      expect(user.name).toBe(validUserData.name);
      expect(user.email).toBe(validUserData.email);
      expect(user).not.toHaveProperty('password'); // No debe incluir contraseña
      expect(user.createdAt).toBeDefined();
      expect(user.updatedAt).toBeDefined();
    });

    test('debe rechazar datos inválidos', async () => {
      const invalidData = {
        name: 'J', // Muy corto
        email: 'email-invalido',
        password: '123' // Muy débil
      };

      await expect(UserService.registerUser(invalidData)).rejects.toThrow('Datos de usuario inválidos');
    });

    test('debe rechazar email duplicado', async () => {
      await UserService.registerUser(validUserData);
      
      await expect(UserService.registerUser({
        ...validUserData,
        name: 'Otro Usuario'
      })).rejects.toThrow('El email ya está registrado');
    });

    test('debe verificar si email existe', async () => {
      await UserService.registerUser(validUserData);
      
      const exists = await UserService.emailExists(validUserData.email);
      const notExists = await UserService.emailExists('noexiste@test.com');
      
      expect(exists).toBe(true);
      expect(notExists).toBe(false);
    });
  });

  describe('Autenticación', () => {
    const userData = {
      name: 'Juan Pérez',
      email: 'juan@test.com',
      password: 'MiPassword123!'
    };

    beforeEach(async () => {
      await UserService.registerUser(userData);
    });

    test('debe autenticar usuario con credenciales correctas', async () => {
      const authenticatedUser = await UserService.authenticateUser(
        userData.email, 
        userData.password
      );
      
      expect(authenticatedUser).toBeDefined();
      expect(authenticatedUser.email).toBe(userData.email);
      expect(authenticatedUser).not.toHaveProperty('password');
    });

    test('debe rechazar contraseña incorrecta', async () => {
      const result = await UserService.authenticateUser(
        userData.email, 
        'password-incorrecto'
      );
      
      expect(result).toBeNull();
    });

    test('debe rechazar email inexistente', async () => {
      const result = await UserService.authenticateUser(
        'noexiste@test.com', 
        userData.password
      );
      
      expect(result).toBeNull();
    });

    test('debe rechazar datos de login inválidos', async () => {
      const result = await UserService.authenticateUser(
        'email-invalido', 
        userData.password
      );
      
      expect(result).toBeNull();
    });
  });

  describe('Búsqueda de usuarios', () => {
    beforeEach(async () => {
      await UserService.registerUser({
        name: 'Juan Pérez',
        email: 'juan@test.com',
        password: 'Password123!'
      });
      
      await UserService.registerUser({
        name: 'María García',
        email: 'maria@test.com',
        password: 'Password123!'
      });
    });

    test('debe encontrar usuario por ID', async () => {
      const users = await UserService.getAllUsers();
      const userId = users[0].id;
      
      const foundUser = await UserService.findUserById(userId);
      
      expect(foundUser).toBeDefined();
      expect(foundUser.id).toBe(userId);
      expect(foundUser).not.toHaveProperty('password');
    });

    test('debe retornar null para ID inexistente', async () => {
      const foundUser = await UserService.findUserById('inexistente');
      expect(foundUser).toBeNull();
    });

    test('debe encontrar usuario por email', async () => {
      const foundUser = await UserService.findUserByEmail('juan@test.com');
      
      expect(foundUser).toBeDefined();
      expect(foundUser.email).toBe('juan@test.com');
      // Este método SÍ incluye contraseña (para autenticación)
      expect(foundUser).toHaveProperty('password');
    });

    test('debe obtener todos los usuarios', async () => {
      const users = await UserService.getAllUsers();
      
      expect(users).toHaveLength(2);
      expect(users[0]).not.toHaveProperty('password');
      expect(users[1]).not.toHaveProperty('password');
    });

    test('debe buscar usuarios por criterios', async () => {
      const results = await UserService.searchUsers({ name: 'Juan' });
      
      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('Juan Pérez');
      expect(results[0]).not.toHaveProperty('password');
    });
  });

  describe('Actualización de usuarios', () => {
    let userId;

    beforeEach(async () => {
      const user = await UserService.registerUser({
        name: 'Juan Pérez',
        email: 'juan@test.com',
        password: 'Password123!'
      });
      userId = user.id;
    });

    test('debe actualizar perfil correctamente', async () => {
      const updateData = { name: 'Juan Carlos Pérez' };
      
      const updatedUser = await UserService.updateUserProfile(userId, updateData);
      
      expect(updatedUser.name).toBe('Juan Carlos Pérez');
      expect(updatedUser.email).toBe('juan@test.com');
      expect(updatedUser).not.toHaveProperty('password');
    });

    test('debe retornar null para usuario inexistente', async () => {
      const result = await UserService.updateUserProfile('inexistente', { name: 'Test' });
      expect(result).toBeNull();
    });

    test('debe rechazar datos de actualización inválidos', async () => {
      const invalidData = { name: 'J' }; // Muy corto
      
      await expect(UserService.updateUserProfile(userId, invalidData))
        .rejects.toThrow('Datos de actualización inválidos');
    });

    test('debe rechazar email duplicado en actualización', async () => {
      // Crear segundo usuario
      await UserService.registerUser({
        name: 'María García',
        email: 'maria@test.com',
        password: 'Password123!'
      });

      // Intentar actualizar con email existente
      await expect(UserService.updateUserProfile(userId, { 
        email: 'maria@test.com' 
      })).rejects.toThrow('El email ya está en uso por otro usuario');
    });
  });

  describe('Eliminación de usuarios', () => {
    let userId;

    beforeEach(async () => {
      const user = await UserService.registerUser({
        name: 'Juan Pérez',
        email: 'juan@test.com',
        password: 'Password123!'
      });
      userId = user.id;
    });

    test('debe eliminar usuario correctamente', async () => {
      const deleted = await UserService.deleteUser(userId);
      expect(deleted).toBe(true);
      
      const foundUser = await UserService.findUserById(userId);
      expect(foundUser).toBeNull();
    });

    test('debe retornar false para usuario inexistente', async () => {
      const deleted = await UserService.deleteUser('inexistente');
      expect(deleted).toBe(false);
    });
  });

  describe('Estadísticas', () => {
    beforeEach(async () => {
      await UserService.registerUser({
        name: 'Juan Pérez',
        email: 'juan@test.com',
        password: 'Password123!'
      });
    });

    test('debe obtener estadísticas de usuarios', async () => {
      const stats = await UserService.getUserStats();
      
      expect(stats.totalUsers).toBe(1);
      expect(stats.recentUsers).toBe(1);
    });
  });
});