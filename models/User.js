const Joi = require('joi');
const bcrypt = require('bcrypt');
const config = require('../config');

/**
 * Esquema de validación para Usuario usando Joi
 */
const userValidationSchema = {
  // Validación para registro de usuario
  register: Joi.object({
    name: Joi.string()
      .min(2)
      .max(50)
      .pattern(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/)
      .required()
      .messages({
        'string.min': 'El nombre debe tener al menos 2 caracteres',
        'string.max': 'El nombre no puede exceder 50 caracteres',
        'string.pattern.base': 'El nombre solo puede contener letras y espacios',
        'any.required': 'El nombre es obligatorio'
      }),
    
    email: Joi.string()
      .email({ tlds: { allow: false } })
      .lowercase()
      .required()
      .messages({
        'string.email': 'Debe ser un email válido',
        'any.required': 'El email es obligatorio'
      }),
    
    password: Joi.string()
      .min(8)
      .max(128)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .required()
      .messages({
        'string.min': 'La contraseña debe tener al menos 8 caracteres',
        'string.max': 'La contraseña no puede exceder 128 caracteres',
        'string.pattern.base': 'La contraseña debe contener al menos: 1 mayúscula, 1 minúscula, 1 número y 1 carácter especial',
        'any.required': 'La contraseña es obligatoria'
      })
  }),

  // Validación para login
  login: Joi.object({
    email: Joi.string()
      .email({ tlds: { allow: false } })
      .lowercase()
      .required()
      .messages({
        'string.email': 'Debe ser un email válido',
        'any.required': 'El email es obligatorio'
      }),
    
    password: Joi.string()
      .required()
      .messages({
        'any.required': 'La contraseña es obligatoria'
      })
  }),

  // Validación para actualización de perfil
  updateProfile: Joi.object({
    name: Joi.string()
      .min(2)
      .max(50)
      .pattern(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/)
      .optional()
      .messages({
        'string.min': 'El nombre debe tener al menos 2 caracteres',
        'string.max': 'El nombre no puede exceder 50 caracteres',
        'string.pattern.base': 'El nombre solo puede contener letras y espacios'
      }),
    
    email: Joi.string()
      .email({ tlds: { allow: false } })
      .lowercase()
      .optional()
      .messages({
        'string.email': 'Debe ser un email válido'
      })
  })
};

/**
 * Clase User - Modelo de Usuario
 */
class User {
  constructor(userData) {
    this.id = userData.id || null;
    this.name = userData.name;
    this.email = userData.email;
    this.password = userData.password; // Hash de la contraseña
    this.createdAt = userData.createdAt || new Date();
    this.updatedAt = userData.updatedAt || new Date();
  }

  /**
   * Valida los datos de registro de usuario
   * @param {Object} userData - Datos del usuario
   * @returns {Object} - Resultado de validación
   */
  static validateRegister(userData) {
    const { error, value } = userValidationSchema.register.validate(userData, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      return {
        isValid: false,
        errors: error.details.map(detail => ({
          field: detail.path[0],
          message: detail.message
        }))
      };
    }

    return {
      isValid: true,
      data: value
    };
  }

  /**
   * Valida los datos de login
   * @param {Object} loginData - Datos de login
   * @returns {Object} - Resultado de validación
   */
  static validateLogin(loginData) {
    const { error, value } = userValidationSchema.login.validate(loginData, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      return {
        isValid: false,
        errors: error.details.map(detail => ({
          field: detail.path[0],
          message: detail.message
        }))
      };
    }

    return {
      isValid: true,
      data: value
    };
  }

  /**
   * Valida los datos de actualización de perfil
   * @param {Object} updateData - Datos a actualizar
   * @returns {Object} - Resultado de validación
   */
  static validateUpdate(updateData) {
    const { error, value } = userValidationSchema.updateProfile.validate(updateData, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      return {
        isValid: false,
        errors: error.details.map(detail => ({
          field: detail.path[0],
          message: detail.message
        }))
      };
    }

    return {
      isValid: true,
      data: value
    };
  }

  /**
   * Genera hash de contraseña usando bcrypt
   * @param {string} password - Contraseña en texto plano
   * @returns {Promise<string>} - Hash de la contraseña
   */
  static async hashPassword(password) {
    try {
      const saltRounds = config.security.bcryptRounds;
      const hashedPassword = await bcrypt.hash(password, saltRounds);
      return hashedPassword;
    } catch (error) {
      throw new Error('Error al generar hash de contraseña: ' + error.message);
    }
  }

  /**
   * Compara contraseña con hash
   * @param {string} password - Contraseña en texto plano
   * @param {string} hashedPassword - Hash almacenado
   * @returns {Promise<boolean>} - True si coinciden
   */
  static async comparePassword(password, hashedPassword) {
    try {
      const isMatch = await bcrypt.compare(password, hashedPassword);
      return isMatch;
    } catch (error) {
      throw new Error('Error al comparar contraseñas: ' + error.message);
    }
  }

  /**
   * Convierte el usuario a objeto JSON seguro (sin contraseña)
   * @returns {Object} - Usuario sin datos sensibles
   */
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }

  /**
   * Crea una nueva instancia de Usuario con contraseña hasheada
   * @param {Object} userData - Datos del usuario
   * @returns {Promise<User>} - Nueva instancia de Usuario
   */
  static async create(userData) {
    // Validar datos
    const validation = this.validateRegister(userData);
    if (!validation.isValid) {
      const error = new Error('Datos de usuario inválidos');
      error.statusCode = 422;
      error.details = validation.errors;
      throw error;
    }

    // Hashear contraseña
    const hashedPassword = await this.hashPassword(validation.data.password);

    // Crear usuario
    const user = new User({
      ...validation.data,
      password: hashedPassword,
      id: this.generateId() // Método para generar ID único
    });

    return user;
  }

  /**
   * Genera un ID único simple (en producción usar UUID o similar)
   * @returns {string} - ID único
   */
  static generateId() {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }
}

module.exports = User;