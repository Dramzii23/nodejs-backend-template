const mongoose = require('mongoose');

// Esquema de Usuario para MongoDB
const UserSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);

/**
 * Servicio de base de datos MongoDB
 * Reemplaza services/database.js con este archivo
 */
class DatabaseService {
  constructor() {
    this.initialized = false;
  }

  /**
   * Inicializa la conexión a MongoDB
   */
  async initialize() {
    try {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/myapp');
      this.initialized = true;
      console.log('MongoDB conectado correctamente');
    } catch (error) {
      console.error('Error conectando a MongoDB:', error);
      throw new Error('No se pudo conectar a MongoDB');
    }
  }

  ensureInitialized() {
    if (!this.initialized) {
      throw new Error('Base de datos no inicializada. Llama a initialize() primero.');
    }
  }

  /**
   * Crear usuario
   */
  async createUser(userData) {
    this.ensureInitialized();
    
    try {
      const user = new User(userData);
      const savedUser = await user.save();
      return savedUser.toObject();
    } catch (error) {
      if (error.code === 11000) {
        const mongoError = new Error('El email ya está registrado');
        mongoError.statusCode = 409;
        throw mongoError;
      }
      throw error;
    }
  }

  /**
   * Buscar usuario por ID
   */
  async findUserById(id) {
    this.ensureInitialized();
    const user = await User.findOne({ id }).lean();
    return user;
  }

  /**
   * Buscar usuario por email
   */
  async findUserByEmail(email) {
    this.ensureInitialized();
    const user = await User.findOne({ email: email.toLowerCase() }).lean();
    return user;
  }

  /**
   * Actualizar usuario
   */
  async updateUser(id, updateData) {
    this.ensureInitialized();
    
    try {
      const updatedUser = await User.findOneAndUpdate(
        { id },
        { ...updateData, updatedAt: new Date() },
        { new: true, lean: true }
      );
      return updatedUser;
    } catch (error) {
      if (error.code === 11000) {
        const mongoError = new Error('El email ya está en uso por otro usuario');
        mongoError.statusCode = 409;
        throw mongoError;
      }
      throw error;
    }
  }

  /**
   * Eliminar usuario
   */
  async deleteUser(id) {
    this.ensureInitialized();
    const result = await User.deleteOne({ id });
    return result.deletedCount > 0;
  }

  /**
   * Obtener todos los usuarios (sin contraseñas)
   */
  async getAllUsers() {
    this.ensureInitialized();
    const users = await User.find({}, { password: 0 }).lean();
    return users;
  }

  /**
   * Contar usuarios
   */
  async countUsers() {
    this.ensureInitialized();
    return await User.countDocuments();
  }

  /**
   * Buscar usuarios por criterios
   */
  async findUsers(criteria) {
    this.ensureInitialized();
    const query = {};
    
    if (criteria.name) {
      query.name = { $regex: criteria.name, $options: 'i' };
    }
    if (criteria.email) {
      query.email = { $regex: criteria.email, $options: 'i' };
    }
    
    const users = await User.find(query, { password: 0 }).lean();
    return users;
  }

  /**
   * Limpiar base de datos (solo para testing)
   */
  async clearDatabase() {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('clearDatabase solo puede usarse en entorno de testing');
    }
    await User.deleteMany({});
  }

  /**
   * Obtener estadísticas
   */
  async getStats() {
    this.ensureInitialized();
    const totalUsers = await User.countDocuments();
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentUsers = await User.countDocuments({ createdAt: { $gte: oneWeekAgo } });
    
    return {
      totalUsers,
      recentUsers,
      lastUpdate: new Date()
    };
  }
}

// Crear instancia singleton
const databaseService = new DatabaseService();

module.exports = databaseService;