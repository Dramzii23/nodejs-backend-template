const User = require('../../models/User');

describe('User Model', () => {
  
  describe('Validación de Registro', () => {
    test('debe validar correctamente datos válidos de registro', () => {
      const validUserData = {
        name: 'Juan Pérez',
        email: 'juan@example.com',
        password: 'MiPassword123!'
      };

      const result = User.validateRegister(validUserData);
      
      expect(result.isValid).toBe(true);
      expect(result.data).toEqual({
        name: 'Juan Pérez',
        email: 'juan@example.com',
        password: 'MiPassword123!'
      });
    });

    test('debe rechazar nombre muy corto', () => {
      const invalidUserData = {
        name: 'J',
        email: 'juan@example.com',
        password: 'MiPassword123!'
      };

      const result = User.validateRegister(invalidUserData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'name',
        message: 'El nombre debe tener al menos 2 caracteres'
      });
    });

    test('debe rechazar email inválido', () => {
      const invalidUserData = {
        name: 'Juan Pérez',
        email: 'email-invalido',
        password: 'MiPassword123!'
      };

      const result = User.validateRegister(invalidUserData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'email',
        message: 'Debe ser un email válido'
      });
    });

    test('debe rechazar contraseña débil', () => {
      const invalidUserData = {
        name: 'Juan Pérez',
        email: 'juan@example.com',
        password: 'password123' // Sin mayúscula ni carácter especial
      };

      const result = User.validateRegister(invalidUserData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors[0].field).toBe('password');
      expect(result.errors[0].message).toContain('La contraseña debe contener al menos');
    });

    test('debe rechazar contraseña muy corta', () => {
      const invalidUserData = {
        name: 'Juan Pérez',
        email: 'juan@example.com',
        password: '123456'
      };

      const result = User.validateRegister(invalidUserData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors[0].field).toBe('password');
      expect(result.errors[0].message).toBe('La contraseña debe tener al menos 8 caracteres');
    });

    test('debe rechazar nombre con números', () => {
      const invalidUserData = {
        name: 'Juan123',
        email: 'juan@example.com',
        password: 'MiPassword123!'
      };

      const result = User.validateRegister(invalidUserData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'name',
        message: 'El nombre solo puede contener letras y espacios'
      });
    });
  });

  describe('Validación de Login', () => {
    test('debe validar correctamente datos válidos de login', () => {
      const validLoginData = {
        email: 'juan@example.com',
        password: 'cualquier-password'
      };

      const result = User.validateLogin(validLoginData);
      
      expect(result.isValid).toBe(true);
      expect(result.data).toEqual(validLoginData);
    });

    test('debe rechazar login sin email', () => {
      const invalidLoginData = {
        password: 'password123'
      };

      const result = User.validateLogin(invalidLoginData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'email',
        message: 'El email es obligatorio'
      });
    });

    test('debe rechazar login sin password', () => {
      const invalidLoginData = {
        email: 'juan@example.com'
      };

      const result = User.validateLogin(invalidLoginData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'password',
        message: 'La contraseña es obligatoria'
      });
    });
  });

  describe('Hash de Contraseñas', () => {
    test('debe generar hash de contraseña correctamente', async () => {
      const password = 'MiPassword123!';
      
      const hashedPassword = await User.hashPassword(password);
      
      expect(hashedPassword).toBeDefined();
      expect(hashedPassword).not.toBe(password);
      expect(hashedPassword.length).toBeGreaterThan(50);
    });

    test('debe comparar contraseñas correctamente', async () => {
      const password = 'MiPassword123!';
      const hashedPassword = await User.hashPassword(password);
      
      const isMatch = await User.comparePassword(password, hashedPassword);
      const isNotMatch = await User.comparePassword('password-incorrecto', hashedPassword);
      
      expect(isMatch).toBe(true);
      expect(isNotMatch).toBe(false);
    });

    test('debe generar hashes diferentes para la misma contraseña', async () => {
      const password = 'MiPassword123!';
      
      const hash1 = await User.hashPassword(password);
      const hash2 = await User.hashPassword(password);
      
      expect(hash1).not.toBe(hash2);
      
      // Pero ambos deben ser válidos
      const isMatch1 = await User.comparePassword(password, hash1);
      const isMatch2 = await User.comparePassword(password, hash2);
      
      expect(isMatch1).toBe(true);
      expect(isMatch2).toBe(true);
    });
  });

  describe('Creación de Usuario', () => {
    test('debe crear usuario con datos válidos', async () => {
      const userData = {
        name: 'Juan Pérez',
        email: 'juan@example.com',
        password: 'MiPassword123!'
      };

      const user = await User.create(userData);
      
      expect(user).toBeInstanceOf(User);
      expect(user.name).toBe('Juan Pérez');
      expect(user.email).toBe('juan@example.com');
      expect(user.password).not.toBe('MiPassword123!'); // Debe estar hasheada
      expect(user.id).toBeDefined();
      expect(user.createdAt).toBeInstanceOf(Date);
    });

    test('debe rechazar creación con datos inválidos', async () => {
      const invalidUserData = {
        name: 'J',
        email: 'email-invalido',
        password: '123'
      };

      await expect(User.create(invalidUserData)).rejects.toThrow('Datos de usuario inválidos');
    });
  });

  describe('Método toJSON', () => {
    test('debe excluir contraseña del JSON', async () => {
      const userData = {
        name: 'Juan Pérez',
        email: 'juan@example.com',
        password: 'MiPassword123!'
      };

      const user = await User.create(userData);
      const userJSON = user.toJSON();
      
      expect(userJSON).toHaveProperty('id');
      expect(userJSON).toHaveProperty('name');
      expect(userJSON).toHaveProperty('email');
      expect(userJSON).toHaveProperty('createdAt');
      expect(userJSON).toHaveProperty('updatedAt');
      expect(userJSON).not.toHaveProperty('password');
    });
  });

  describe('Validación de Actualización', () => {
    test('debe validar correctamente datos de actualización', () => {
      const updateData = {
        name: 'Juan Carlos Pérez'
      };

      const result = User.validateUpdate(updateData);
      
      expect(result.isValid).toBe(true);
      expect(result.data).toEqual(updateData);
    });

    test('debe permitir actualización vacía', () => {
      const updateData = {};

      const result = User.validateUpdate(updateData);
      
      expect(result.isValid).toBe(true);
      expect(result.data).toEqual({});
    });

    test('debe rechazar nombre inválido en actualización', () => {
      const updateData = {
        name: 'J'
      };

      const result = User.validateUpdate(updateData);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'name',
        message: 'El nombre debe tener al menos 2 caracteres'
      });
    });
  });
});