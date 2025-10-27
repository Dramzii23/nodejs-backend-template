const User = require('../models/User');
const databaseService = require('./database');

/**
 * Servicio para operaciones CRUD de usuarios
 * Combina el modelo User con el servicio de base de datos
 */
class UserService {
  
  /**
   * Inicializa el servicio de usuarios
   */
  static async initialize() {
    await databaseService.initialize();
  }

  /**
   * Registra un nuevo usuario
   * @param {Object} userData - Datos del usuario (name, email, password)
   * @returns {Promise<Object>} - Usuario creado (sin contraseña)
   */
  static async registerUser(userData) {
    try {
      // Crear usuario usando el modelo (incluye validación y hash de contraseña)
      const user = await User.create(userData);
      
      // Guardar en base de datos
      const savedUser = await databaseService.createUser({
        id: user.id,
        name: user.name,
        email: user.email,
        password: user.password, // Ya está hasheada
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      });

      // Retornar sin contraseña
      return new User(savedUser).toJSON();
    } catch (error) {
      // Re-lanzar errores de validación y conflictos
      if (error.statusCode) {
        throw error;
      }
      
      // Error genérico
      const serviceError = new Error('Error al registrar usuario');
      serviceError.statusCode = 500;
      serviceError.originalError = error;
      throw serviceError;
    }
  }

  /**
   * Busca un usuario por email (incluye contraseña para autenticación)
   * @param {string} email - Email del usuario
   * @returns {Promise<Object|null>} - Usuario completo o null
   */
  static async findUserByEmail(email) {
    try {
      const userData = await databaseService.findUserByEmail(email);
      return userData ? new User(userData) : null;
    } catch (error) {
      const serviceError = new Error('Error al buscar usuario por email');
      serviceError.statusCode = 500;
      serviceError.originalError = error;
      throw serviceError;
    }
  }

  /**
   * Busca un usuario por ID
   * @param {string} id - ID del usuario
   * @returns {Promise<Object|null>} - Usuario (sin contraseña) o null
   */
  static async findUserById(id) {
    try {
      const userData = await databaseService.findUserById(id);
      return userData ? new User(userData).toJSON() : null;
    } catch (error) {
      const serviceError = new Error('Error al buscar usuario por ID');
      serviceError.statusCode = 500;
      serviceError.originalError = error;
      throw serviceError;
    }
  }

  /**
   * Actualiza el perfil de un usuario
   * @param {string} id - ID del usuario
   * @param {Object} updateData - Datos a actualizar
   * @returns {Promise<Object|null>} - Usuario actualizado (sin contraseña) o null
   */
  static async updateUserProfile(id, updateData) {
    try {
      // Validar datos de actualización
      const validation = User.validateUpdate(updateData);
      if (!validation.isValid) {
        const error = new Error('Datos de actualización inválidos');
        error.statusCode = 422;
        error.details = validation.errors;
        throw error;
      }

      // Actualizar en base de datos
      const updatedUser = await databaseService.updateUser(id, validation.data);
      
      return updatedUser ? new User(updatedUser).toJSON() : null;
    } catch (error) {
      // Re-lanzar errores de validación y conflictos
      if (error.statusCode) {
        throw error;
      }
      
      // Error genérico
      const serviceError = new Error('Error al actualizar perfil de usuario');
      serviceError.statusCode = 500;
      serviceError.originalError = error;
      throw serviceError;
    }
  }

  /**
   * Elimina un usuario
   * @param {string} id - ID del usuario
   * @returns {Promise<boolean>} - true si se eliminó, false si no existía
   */
  static async deleteUser(id) {
    try {
      return await databaseService.deleteUser(id);
    } catch (error) {
      const serviceError = new Error('Error al eliminar usuario');
      serviceError.statusCode = 500;
      serviceError.originalError = error;
      throw serviceError;
    }
  }

  /**
   * Obtiene todos los usuarios (sin contraseñas)
   * @returns {Promise<Array>} - Array de usuarios
   */
  static async getAllUsers() {
    try {
      return await databaseService.getAllUsers();
    } catch (error) {
      const serviceError = new Error('Error al obtener usuarios');
      serviceError.statusCode = 500;
      serviceError.originalError = error;
      throw serviceError;
    }
  }

  /**
   * Verifica si un email ya está registrado
   * @param {string} email - Email a verificar
   * @returns {Promise<boolean>} - true si existe, false si no
   */
  static async emailExists(email) {
    try {
      const user = await databaseService.findUserByEmail(email);
      return user !== null;
    } catch (error) {
      const serviceError = new Error('Error al verificar email');
      serviceError.statusCode = 500;
      serviceError.originalError = error;
      throw serviceError;
    }
  }

  /**
   * Busca usuarios por criterios
   * @param {Object} criteria - Criterios de búsqueda
   * @returns {Promise<Array>} - Array de usuarios que coinciden (sin contraseñas)
   */
  static async searchUsers(criteria) {
    try {
      const users = await databaseService.findUsers(criteria);
      return users.map(userData => new User(userData).toJSON());
    } catch (error) {
      const serviceError = new Error('Error al buscar usuarios');
      serviceError.statusCode = 500;
      serviceError.originalError = error;
      throw serviceError;
    }
  }

  /**
   * Obtiene estadísticas de usuarios
   * @returns {Promise<Object>} - Estadísticas
   */
  static async getUserStats() {
    try {
      return await databaseService.getStats();
    } catch (error) {
      const serviceError = new Error('Error al obtener estadísticas');
      serviceError.statusCode = 500;
      serviceError.originalError = error;
      throw serviceError;
    }
  }

  /**
   * Autentica un usuario (verifica email y contraseña)
   * @param {string} email - Email del usuario
   * @param {string} password - Contraseña en texto plano
   * @returns {Promise<Object|null>} - Usuario autenticado (sin contraseña) o null
   */
  static async authenticateUser(email, password) {
    try {
      // Validar datos de login
      const validation = User.validateLogin({ email, password });
      if (!validation.isValid) {
        return null; // Credenciales inválidas
      }

      // Buscar usuario por email (incluye contraseña)
      const user = await this.findUserByEmail(email);
      if (!user) {
        return null; // Usuario no encontrado
      }

      // Verificar contraseña
      const isPasswordValid = await User.comparePassword(password, user.password);
      if (!isPasswordValid) {
        return null; // Contraseña incorrecta
      }

      // Retornar usuario sin contraseña
      return user.toJSON();
    } catch (error) {
      const serviceError = new Error('Error al autenticar usuario');
      serviceError.statusCode = 500;
      serviceError.originalError = error;
      throw serviceError;
    }
  }
}

module.exports = UserService;