const jwt = require('jsonwebtoken');
const UserService = require('./userService');
const config = require('../config');

/**
 * Servicio de autenticación JWT
 * Maneja generación de tokens, login, registro y verificación
 */
class AuthService {

  /**
   * Genera un JWT token para un usuario
   * @param {Object} user - Datos del usuario (sin contraseña)
   * @returns {string} - JWT token
   */
  static generateToken(user) {
    try {
      const payload = {
        id: user.id,
        email: user.email,
        name: user.name,
        iat: Math.floor(Date.now() / 1000), // Issued at
      };

      const token = jwt.sign(payload, config.jwt.secret, {
        expiresIn: config.jwt.expiresIn,
        issuer: 'mobile-app-backend',
        audience: 'mobile-app-clients'
      });

      return token;
    } catch (error) {
      const authError = new Error('Error al generar token de autenticación');
      authError.statusCode = 500;
      authError.originalError = error;
      throw authError;
    }
  }

  /**
   * Verifica y decodifica un JWT token
   * @param {string} token - JWT token
   * @returns {Object} - Datos decodificados del token
   */
  static verifyToken(token) {
    try {
      const decoded = jwt.verify(token, config.jwt.secret, {
        issuer: 'mobile-app-backend',
        audience: 'mobile-app-clients'
      });

      return decoded;
    } catch (error) {
      let authError;
      
      if (error.name === 'TokenExpiredError') {
        authError = new Error('Token expirado');
        authError.statusCode = 401;
        authError.code = 'TOKEN_EXPIRED';
      } else if (error.name === 'JsonWebTokenError') {
        authError = new Error('Token inválido');
        authError.statusCode = 401;
        authError.code = 'INVALID_TOKEN';
      } else if (error.name === 'NotBeforeError') {
        authError = new Error('Token no válido aún');
        authError.statusCode = 401;
        authError.code = 'TOKEN_NOT_ACTIVE';
      } else {
        authError = new Error('Error al verificar token');
        authError.statusCode = 401;
        authError.code = 'TOKEN_VERIFICATION_FAILED';
      }
      
      authError.originalError = error;
      throw authError;
    }
  }

  /**
   * Registra un nuevo usuario y genera token
   * @param {Object} userData - Datos del usuario (name, email, password)
   * @returns {Promise<Object>} - Usuario y token
   */
  static async register(userData) {
    try {
      // Registrar usuario usando UserService
      const user = await UserService.registerUser(userData);
      
      // Generar token para el usuario registrado
      const token = this.generateToken(user);
      
      return {
        success: true,
        message: 'Usuario registrado exitosamente',
        data: {
          user,
          token,
          expiresIn: config.jwt.expiresIn
        }
      };
    } catch (error) {
      // Re-lanzar errores de validación y conflictos
      if (error.statusCode) {
        throw error;
      }
      
      // Error genérico
      const authError = new Error('Error en el registro de usuario');
      authError.statusCode = 500;
      authError.originalError = error;
      throw authError;
    }
  }

  /**
   * Autentica un usuario y genera token
   * @param {string} email - Email del usuario
   * @param {string} password - Contraseña del usuario
   * @returns {Promise<Object>} - Usuario y token
   */
  static async login(email, password) {
    try {
      // Autenticar usuario usando UserService
      const user = await UserService.authenticateUser(email, password);
      
      if (!user) {
        const error = new Error('Credenciales inválidas');
        error.statusCode = 401;
        error.code = 'INVALID_CREDENTIALS';
        throw error;
      }
      
      // Generar token para el usuario autenticado
      const token = this.generateToken(user);
      
      return {
        success: true,
        message: 'Login exitoso',
        data: {
          user,
          token,
          expiresIn: config.jwt.expiresIn
        }
      };
    } catch (error) {
      // Re-lanzar errores con statusCode
      if (error.statusCode) {
        throw error;
      }
      
      // Error genérico
      const authError = new Error('Error en el login');
      authError.statusCode = 500;
      authError.originalError = error;
      throw authError;
    }
  }

  /**
   * Obtiene información del usuario actual basado en el token
   * @param {string} token - JWT token
   * @returns {Promise<Object>} - Información del usuario
   */
  static async getCurrentUser(token) {
    try {
      // Verificar y decodificar token
      const decoded = this.verifyToken(token);
      
      // Buscar usuario actualizado en base de datos
      const user = await UserService.findUserById(decoded.id);
      
      if (!user) {
        const error = new Error('Usuario no encontrado');
        error.statusCode = 404;
        error.code = 'USER_NOT_FOUND';
        throw error;
      }
      
      return {
        success: true,
        message: 'Usuario obtenido exitosamente',
        data: {
          user
        }
      };
    } catch (error) {
      // Re-lanzar errores con statusCode
      if (error.statusCode) {
        throw error;
      }
      
      // Error genérico
      const authError = new Error('Error al obtener usuario actual');
      authError.statusCode = 500;
      authError.originalError = error;
      throw authError;
    }
  }

  /**
   * Refresca un token (genera uno nuevo)
   * @param {string} token - JWT token actual
   * @returns {Promise<Object>} - Nuevo token
   */
  static async refreshToken(token) {
    try {
      // Verificar token actual (puede estar expirado)
      let decoded;
      try {
        decoded = this.verifyToken(token);
      } catch (error) {
        // Si está expirado, intentar decodificar sin verificar
        if (error.code === 'TOKEN_EXPIRED') {
          decoded = jwt.decode(token);
          if (!decoded) {
            throw error;
          }
        } else {
          throw error;
        }
      }
      
      // Buscar usuario actualizado
      const user = await UserService.findUserById(decoded.id);
      
      if (!user) {
        const error = new Error('Usuario no encontrado');
        error.statusCode = 404;
        error.code = 'USER_NOT_FOUND';
        throw error;
      }
      
      // Generar nuevo token
      const newToken = this.generateToken(user);
      
      return {
        success: true,
        message: 'Token refrescado exitosamente',
        data: {
          user,
          token: newToken,
          expiresIn: config.jwt.expiresIn
        }
      };
    } catch (error) {
      // Re-lanzar errores con statusCode
      if (error.statusCode) {
        throw error;
      }
      
      // Error genérico
      const authError = new Error('Error al refrescar token');
      authError.statusCode = 500;
      authError.originalError = error;
      throw authError;
    }
  }

  /**
   * Extrae el token del header Authorization
   * @param {string} authHeader - Header Authorization
   * @returns {string|null} - Token extraído o null
   */
  static extractTokenFromHeader(authHeader) {
    if (!authHeader) {
      return null;
    }
    
    // Formato esperado: "Bearer <token>"
    const parts = authHeader.split(' ');
    
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return null;
    }
    
    return parts[1];
  }

  /**
   * Valida el formato de un token JWT (sin verificar firma)
   * @param {string} token - Token a validar
   * @returns {boolean} - true si el formato es válido
   */
  static isValidTokenFormat(token) {
    if (!token || typeof token !== 'string') {
      return false;
    }
    
    // Un JWT debe tener exactamente 3 partes separadas por puntos
    const parts = token.split('.');
    return parts.length === 3;
  }

  /**
   * Obtiene información del token sin verificar (solo decodifica)
   * @param {string} token - JWT token
   * @returns {Object|null} - Payload decodificado o null
   */
  static decodeToken(token) {
    try {
      return jwt.decode(token);
    } catch (error) {
      return null;
    }
  }

  /**
   * Verifica si un token está expirado
   * @param {string} token - JWT token
   * @returns {boolean} - true si está expirado
   */
  static isTokenExpired(token) {
    try {
      const decoded = this.decodeToken(token);
      if (!decoded || !decoded.exp) {
        return true;
      }
      
      const currentTime = Math.floor(Date.now() / 1000);
      return decoded.exp < currentTime;
    } catch (error) {
      return true;
    }
  }

  /**
   * Obtiene el tiempo restante de un token en segundos
   * @param {string} token - JWT token
   * @returns {number} - Segundos restantes (0 si expirado)
   */
  static getTokenTimeRemaining(token) {
    try {
      const decoded = this.decodeToken(token);
      if (!decoded || !decoded.exp) {
        return 0;
      }
      
      const currentTime = Math.floor(Date.now() / 1000);
      const remaining = decoded.exp - currentTime;
      
      return Math.max(0, remaining);
    } catch (error) {
      return 0;
    }
  }
}

module.exports = AuthService;