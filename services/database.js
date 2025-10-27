const fs = require('fs').promises;
const path = require('path');

/**
 * Servicio de base de datos simple usando archivos JSON
 * En producción se puede reemplazar por MongoDB, PostgreSQL, etc.
 */
class DatabaseService {
  constructor() {
    this.dataDir = path.join(__dirname, '../data');
    this.usersFile = path.join(this.dataDir, 'users.json');
    this.initialized = false;
  }

  /**
   * Inicializa la base de datos creando directorios y archivos necesarios
   */
  async initialize() {
    try {
      // Crear directorio de datos si no existe
      await fs.mkdir(this.dataDir, { recursive: true });
      
      // Crear archivo de usuarios si no existe
      try {
        await fs.access(this.usersFile);
      } catch (error) {
        // El archivo no existe, crearlo con array vacío
        await fs.writeFile(this.usersFile, JSON.stringify([], null, 2));
      }
      
      this.initialized = true;
      console.log('Base de datos inicializada correctamente');
    } catch (error) {
      console.error('Error inicializando base de datos:', error);
      throw new Error('No se pudo inicializar la base de datos');
    }
  }

  /**
   * Verifica que la base de datos esté inicializada
   */
  ensureInitialized() {
    if (!this.initialized) {
      throw new Error('Base de datos no inicializada. Llama a initialize() primero.');
    }
  }

  /**
   * Lee todos los usuarios del archivo
   * @returns {Promise<Array>} - Array de usuarios
   */
  async readUsers() {
    this.ensureInitialized();
    try {
      const data = await fs.readFile(this.usersFile, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error leyendo usuarios:', error);
      throw new Error('Error al leer datos de usuarios');
    }
  }

  /**
   * Escribe usuarios al archivo
   * @param {Array} users - Array de usuarios
   */
  async writeUsers(users) {
    this.ensureInitialized();
    try {
      await fs.writeFile(this.usersFile, JSON.stringify(users, null, 2));
    } catch (error) {
      console.error('Error escribiendo usuarios:', error);
      throw new Error('Error al guardar datos de usuarios');
    }
  }

  /**
   * Busca un usuario por ID
   * @param {string} id - ID del usuario
   * @returns {Promise<Object|null>} - Usuario encontrado o null
   */
  async findUserById(id) {
    const users = await this.readUsers();
    return users.find(user => user.id === id) || null;
  }

  /**
   * Busca un usuario por email
   * @param {string} email - Email del usuario
   * @returns {Promise<Object|null>} - Usuario encontrado o null
   */
  async findUserByEmail(email) {
    const users = await this.readUsers();
    return users.find(user => user.email.toLowerCase() === email.toLowerCase()) || null;
  }

  /**
   * Crea un nuevo usuario
   * @param {Object} userData - Datos del usuario
   * @returns {Promise<Object>} - Usuario creado
   */
  async createUser(userData) {
    const users = await this.readUsers();
    
    // Verificar que el email no exista
    const existingUser = users.find(user => user.email.toLowerCase() === userData.email.toLowerCase());
    if (existingUser) {
      const error = new Error('El email ya está registrado');
      error.statusCode = 409; // Conflict
      throw error;
    }

    // Agregar timestamps
    const newUser = {
      ...userData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    users.push(newUser);
    await this.writeUsers(users);
    
    return newUser;
  }

  /**
   * Actualiza un usuario existente
   * @param {string} id - ID del usuario
   * @param {Object} updateData - Datos a actualizar
   * @returns {Promise<Object|null>} - Usuario actualizado o null si no existe
   */
  async updateUser(id, updateData) {
    const users = await this.readUsers();
    const userIndex = users.findIndex(user => user.id === id);
    
    if (userIndex === -1) {
      return null;
    }

    // Si se está actualizando el email, verificar que no exista
    if (updateData.email) {
      const existingUser = users.find(user => 
        user.email.toLowerCase() === updateData.email.toLowerCase() && user.id !== id
      );
      if (existingUser) {
        const error = new Error('El email ya está en uso por otro usuario');
        error.statusCode = 409; // Conflict
        throw error;
      }
    }

    // Actualizar usuario
    users[userIndex] = {
      ...users[userIndex],
      ...updateData,
      updatedAt: new Date().toISOString()
    };

    await this.writeUsers(users);
    return users[userIndex];
  }

  /**
   * Elimina un usuario
   * @param {string} id - ID del usuario
   * @returns {Promise<boolean>} - true si se eliminó, false si no existía
   */
  async deleteUser(id) {
    const users = await this.readUsers();
    const userIndex = users.findIndex(user => user.id === id);
    
    if (userIndex === -1) {
      return false;
    }

    users.splice(userIndex, 1);
    await this.writeUsers(users);
    return true;
  }

  /**
   * Obtiene todos los usuarios (sin contraseñas)
   * @returns {Promise<Array>} - Array de usuarios sin datos sensibles
   */
  async getAllUsers() {
    const users = await this.readUsers();
    return users.map(user => {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
  }

  /**
   * Cuenta el total de usuarios
   * @returns {Promise<number>} - Número total de usuarios
   */
  async countUsers() {
    const users = await this.readUsers();
    return users.length;
  }

  /**
   * Busca usuarios por criterios
   * @param {Object} criteria - Criterios de búsqueda
   * @returns {Promise<Array>} - Array de usuarios que coinciden
   */
  async findUsers(criteria) {
    const users = await this.readUsers();
    
    return users.filter(user => {
      return Object.keys(criteria).every(key => {
        if (key === 'email') {
          return user[key].toLowerCase().includes(criteria[key].toLowerCase());
        }
        return user[key] && user[key].toString().toLowerCase().includes(criteria[key].toString().toLowerCase());
      });
    });
  }

  /**
   * Limpia toda la base de datos (solo para testing)
   */
  async clearDatabase() {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('clearDatabase solo puede usarse en entorno de testing');
    }
    await this.writeUsers([]);
  }

  /**
   * Obtiene estadísticas de la base de datos
   * @returns {Promise<Object>} - Estadísticas
   */
  async getStats() {
    const users = await this.readUsers();
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const recentUsers = users.filter(user => 
      new Date(user.createdAt) > oneWeekAgo
    );

    return {
      totalUsers: users.length,
      recentUsers: recentUsers.length,
      lastUpdate: users.length > 0 ? Math.max(...users.map(u => new Date(u.updatedAt))) : null
    };
  }
}

// Crear instancia singleton
const databaseService = new DatabaseService();

module.exports = databaseService;