const databaseService = require('../../services/database');
const path = require('path');
const fs = require('fs').promises;

describe('Database Service', () => {
  
  beforeAll(async () => {
    // Inicializar base de datos para tests
    await databaseService.initialize();
  });

  beforeEach(async () => {
    // Limpiar base de datos antes de cada test
    await databaseService.clearDatabase();
  });

  describe('Inicialización', () => {
    test('debe inicializar correctamente', async () => {
      expect(databaseService.initialized).toBe(true);
    });

    test('debe crear directorio de datos', async () => {
      const dataDir = path.join(__dirname, '../../data');
      const stats = await fs.stat(dataDir);
      expect(stats.isDirectory()).toBe(true);
    });

    test('debe crear archivo de usuarios', async () => {
      const usersFile = path.join(__dirname, '../../data/users.json');
      const stats = await fs.stat(usersFile);
      expect(stats.isFile()).toBe(true);
    });
  });

  describe('Operaciones CRUD', () => {
    const testUser = {
      id: 'test-user-1',
      name: 'Juan Pérez',
      email: 'juan@test.com',
      password: 'hashed-password'
    };

    test('debe crear un usuario correctamente', async () => {
      const createdUser = await databaseService.createUser(testUser);
      
      expect(createdUser).toMatchObject(testUser);
      expect(createdUser.createdAt).toBeDefined();
      expect(createdUser.updatedAt).toBeDefined();
    });

    test('debe rechazar usuario con email duplicado', async () => {
      await databaseService.createUser(testUser);
      
      await expect(databaseService.createUser({
        ...testUser,
        id: 'different-id'
      })).rejects.toThrow('El email ya está registrado');
    });

    test('debe encontrar usuario por ID', async () => {
      await databaseService.createUser(testUser);
      
      const foundUser = await databaseService.findUserById(testUser.id);
      expect(foundUser).toMatchObject(testUser);
    });

    test('debe encontrar usuario por email', async () => {
      await databaseService.createUser(testUser);
      
      const foundUser = await databaseService.findUserByEmail(testUser.email);
      expect(foundUser).toMatchObject(testUser);
    });

    test('debe encontrar usuario por email sin importar mayúsculas', async () => {
      await databaseService.createUser(testUser);
      
      const foundUser = await databaseService.findUserByEmail('JUAN@TEST.COM');
      expect(foundUser).toMatchObject(testUser);
    });

    test('debe retornar null para usuario inexistente', async () => {
      const foundUser = await databaseService.findUserById('inexistente');
      expect(foundUser).toBeNull();
    });

    test('debe actualizar usuario correctamente', async () => {
      await databaseService.createUser(testUser);
      
      const updateData = { name: 'Juan Carlos Pérez' };
      const updatedUser = await databaseService.updateUser(testUser.id, updateData);
      
      expect(updatedUser.name).toBe('Juan Carlos Pérez');
      expect(updatedUser.email).toBe(testUser.email);
      expect(updatedUser.updatedAt).not.toBe(updatedUser.createdAt);
    });

    test('debe retornar null al actualizar usuario inexistente', async () => {
      const result = await databaseService.updateUser('inexistente', { name: 'Test' });
      expect(result).toBeNull();
    });

    test('debe rechazar actualización con email duplicado', async () => {
      const user1 = { ...testUser, id: 'user1' };
      const user2 = { ...testUser, id: 'user2', email: 'user2@test.com' };
      
      await databaseService.createUser(user1);
      await databaseService.createUser(user2);
      
      await expect(databaseService.updateUser('user2', { 
        email: 'juan@test.com' 
      })).rejects.toThrow('El email ya está en uso por otro usuario');
    });

    test('debe eliminar usuario correctamente', async () => {
      await databaseService.createUser(testUser);
      
      const deleted = await databaseService.deleteUser(testUser.id);
      expect(deleted).toBe(true);
      
      const foundUser = await databaseService.findUserById(testUser.id);
      expect(foundUser).toBeNull();
    });

    test('debe retornar false al eliminar usuario inexistente', async () => {
      const deleted = await databaseService.deleteUser('inexistente');
      expect(deleted).toBe(false);
    });
  });

  describe('Operaciones de consulta', () => {
    beforeEach(async () => {
      // Crear usuarios de prueba
      await databaseService.createUser({
        id: 'user1',
        name: 'Juan Pérez',
        email: 'juan@test.com',
        password: 'hash1'
      });
      
      await databaseService.createUser({
        id: 'user2',
        name: 'María García',
        email: 'maria@test.com',
        password: 'hash2'
      });
    });

    test('debe obtener todos los usuarios sin contraseñas', async () => {
      const users = await databaseService.getAllUsers();
      
      expect(users).toHaveLength(2);
      expect(users[0]).not.toHaveProperty('password');
      expect(users[1]).not.toHaveProperty('password');
    });

    test('debe contar usuarios correctamente', async () => {
      const count = await databaseService.countUsers();
      expect(count).toBe(2);
    });

    test('debe buscar usuarios por criterios', async () => {
      const results = await databaseService.findUsers({ name: 'Juan' });
      
      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('Juan Pérez');
    });

    test('debe obtener estadísticas', async () => {
      const stats = await databaseService.getStats();
      
      expect(stats.totalUsers).toBe(2);
      expect(stats.recentUsers).toBe(2); // Creados hace menos de una semana
    });
  });

  describe('Manejo de errores', () => {
    test('debe lanzar error si no está inicializada', () => {
      const uninitializedService = new (require('../../services/database').constructor)();
      
      expect(() => uninitializedService.ensureInitialized()).toThrow('Base de datos no inicializada');
    });

    test('clearDatabase solo debe funcionar en entorno de test', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      
      await expect(databaseService.clearDatabase()).rejects.toThrow('clearDatabase solo puede usarse en entorno de testing');
      
      process.env.NODE_ENV = originalEnv;
    });
  });
});