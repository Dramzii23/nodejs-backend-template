const admin = require('firebase-admin');

/**
 * Servicio de base de datos Firebase Firestore
 * Reemplaza services/database.js con este archivo
 */
class DatabaseService {
  constructor() {
    this.initialized = false;
    this.db = null;
  }

  /**
   * Inicializa Firebase Admin SDK
   */
  async initialize() {
    try {
      // Inicializar Firebase Admin
      if (!admin.apps.length) {
        admin.initializeApp({
          credential: admin.credential.cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          }),
          databaseURL: `https://${process.env.FIREBASE_PROJECT_ID}.firebaseio.com`
        });
      }
      
      this.db = admin.firestore();
      this.initialized = true;
      console.log('Firebase conectado correctamente');
    } catch (error) {
      console.error('Error conectando a Firebase:', error);
      throw new Error('No se pudo conectar a Firebase');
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
      // Verificar que el email no exista
      const existingUser = await this.findUserByEmail(userData.email);
      if (existingUser) {
        const error = new Error('El email ya está registrado');
        error.statusCode = 409;
        throw error;
      }

      // Crear usuario en Firestore
      const userRef = this.db.collection('users').doc(userData.id);
      const userWithTimestamp = {
        ...userData,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };
      
      await userRef.set(userWithTimestamp);
      
      // Obtener el documento creado
      const doc = await userRef.get();
      return { id: doc.id, ...doc.data() };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Buscar usuario por ID
   */
  async findUserById(id) {
    this.ensureInitialized();
    
    try {
      const doc = await this.db.collection('users').doc(id).get();
      if (!doc.exists) {
        return null;
      }
      return { id: doc.id, ...doc.data() };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Buscar usuario por email
   */
  async findUserByEmail(email) {
    this.ensureInitialized();
    
    try {
      const snapshot = await this.db.collection('users')
        .where('email', '==', email.toLowerCase())
        .limit(1)
        .get();
      
      if (snapshot.empty) {
        return null;
      }
      
      const doc = snapshot.docs[0];
      return { id: doc.id, ...doc.data() };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Actualizar usuario
   */
  async updateUser(id, updateData) {
    this.ensureInitialized();
    
    try {
      // Si se está actualizando el email, verificar que no exista
      if (updateData.email) {
        const existingUser = await this.findUserByEmail(updateData.email);
        if (existingUser && existingUser.id !== id) {
          const error = new Error('El email ya está en uso por otro usuario');
          error.statusCode = 409;
          throw error;
        }
      }

      const userRef = this.db.collection('users').doc(id);
      const updateWithTimestamp = {
        ...updateData,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };
      
      await userRef.update(updateWithTimestamp);
      
      // Obtener el documento actualizado
      const doc = await userRef.get();
      if (!doc.exists) {
        return null;
      }
      
      return { id: doc.id, ...doc.data() };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Eliminar usuario
   */
  async deleteUser(id) {
    this.ensureInitialized();
    
    try {
      const userRef = this.db.collection('users').doc(id);
      const doc = await userRef.get();
      
      if (!doc.exists) {
        return false;
      }
      
      await userRef.delete();
      return true;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Obtener todos los usuarios (sin contraseñas)
   */
  async getAllUsers() {
    this.ensureInitialized();
    
    try {
      const snapshot = await this.db.collection('users').get();
      const users = [];
      
      snapshot.forEach(doc => {
        const userData = doc.data();
        delete userData.password; // Remover contraseña
        users.push({ id: doc.id, ...userData });
      });
      
      return users;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Contar usuarios
   */
  async countUsers() {
    this.ensureInitialized();
    
    try {
      const snapshot = await this.db.collection('users').get();
      return snapshot.size;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Buscar usuarios por criterios
   */
  async findUsers(criteria) {
    this.ensureInitialized();
    
    try {
      let query = this.db.collection('users');
      
      // Firebase tiene limitaciones en queries complejas
      // Para búsquedas más avanzadas, considera usar Algolia
      if (criteria.email) {
        query = query.where('email', '>=', criteria.email.toLowerCase())
                     .where('email', '<=', criteria.email.toLowerCase() + '\uf8ff');
      }
      
      const snapshot = await query.get();
      const users = [];
      
      snapshot.forEach(doc => {
        const userData = doc.data();
        delete userData.password;
        
        // Filtro adicional para nombre (client-side)
        if (criteria.name) {
          if (userData.name && userData.name.toLowerCase().includes(criteria.name.toLowerCase())) {
            users.push({ id: doc.id, ...userData });
          }
        } else {
          users.push({ id: doc.id, ...userData });
        }
      });
      
      return users;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Limpiar base de datos (solo para testing)
   */
  async clearDatabase() {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('clearDatabase solo puede usarse en entorno de testing');
    }
    
    try {
      const snapshot = await this.db.collection('users').get();
      const batch = this.db.batch();
      
      snapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
    } catch (error) {
      throw error;
    }
  }

  /**
   * Obtener estadísticas
   */
  async getStats() {
    this.ensureInitialized();
    
    try {
      const totalUsers = await this.countUsers();
      const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      const recentSnapshot = await this.db.collection('users')
        .where('createdAt', '>=', oneWeekAgo)
        .get();
      
      return {
        totalUsers,
        recentUsers: recentSnapshot.size,
        lastUpdate: new Date()
      };
    } catch (error) {
      throw error;
    }
  }
}

// Crear instancia singleton
const databaseService = new DatabaseService();

module.exports = databaseService;