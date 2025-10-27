const AuthService = require('../services/authService');
const UserService = require('../services/userService');

/**
 * Controlador de autenticación
 * Maneja las peticiones HTTP relacionadas con autenticación
 */
class AuthController {

  /**
   * Registra un nuevo usuario
   * POST /api/auth/register
   */
  static async register(req, res, next) {
    try {
      const { name, email, password } = req.body;

      // Validar que se proporcionen todos los campos requeridos
      if (!name || !email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Todos los campos son obligatorios',
          error: {
            code: 400,
            type: 'MISSING_REQUIRED_FIELDS',
            timestamp: new Date().toISOString(),
            details: {
              name: !name ? 'El nombre es obligatorio' : null,
              email: !email ? 'El email es obligatorio' : null,
              password: !password ? 'La contraseña es obligatoria' : null
            }
          }
        });
      }

      // Registrar usuario usando AuthService
      const result = await AuthService.register({ name, email, password });

      // Respuesta exitosa
      res.status(201).json(result);

    } catch (error) {
      // Manejar errores específicos
      if (error.statusCode === 422) {
        // Error de validación
        return res.status(422).json({
          success: false,
          message: error.message,
          error: {
            code: 422,
            type: 'VALIDATION_ERROR',
            timestamp: new Date().toISOString(),
            details: error.details || null
          }
        });
      }

      if (error.statusCode === 409) {
        // Email duplicado
        return res.status(409).json({
          success: false,
          message: error.message,
          error: {
            code: 409,
            type: 'EMAIL_ALREADY_EXISTS',
            timestamp: new Date().toISOString()
          }
        });
      }

      // Error genérico - pasar al middleware de manejo de errores
      next(error);
    }
  }

  /**
   * Autentica un usuario (login)
   * POST /api/auth/login
   */
  static async login(req, res, next) {
    try {
      const { email, password } = req.body;

      // Validar que se proporcionen todos los campos requeridos
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email y contraseña son obligatorios',
          error: {
            code: 400,
            type: 'MISSING_CREDENTIALS',
            timestamp: new Date().toISOString(),
            details: {
              email: !email ? 'El email es obligatorio' : null,
              password: !password ? 'La contraseña es obligatoria' : null
            }
          }
        });
      }

      // Autenticar usuario usando AuthService
      const result = await AuthService.login(email, password);

      // Respuesta exitosa
      res.status(200).json(result);

    } catch (error) {
      // Manejar errores específicos
      if (error.statusCode === 401) {
        // Credenciales inválidas
        return res.status(401).json({
          success: false,
          message: 'Credenciales inválidas',
          error: {
            code: 401,
            type: 'INVALID_CREDENTIALS',
            timestamp: new Date().toISOString()
          }
        });
      }

      // Error genérico - pasar al middleware de manejo de errores
      next(error);
    }
  }

  /**
   * Obtiene información del usuario actual
   * GET /api/auth/me
   * Requiere autenticación (middleware authenticate)
   */
  static async getCurrentUser(req, res, next) {
    try {
      // El middleware authenticate ya verificó el token y agregó req.user
      // Obtener información actualizada del usuario desde la base de datos
      const user = await UserService.findUserById(req.user.id);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no encontrado',
          error: {
            code: 404,
            type: 'USER_NOT_FOUND',
            timestamp: new Date().toISOString()
          }
        });
      }

      // Respuesta exitosa
      res.status(200).json({
        success: true,
        message: 'Usuario obtenido exitosamente',
        data: {
          user
        }
      });

    } catch (error) {
      // Error genérico - pasar al middleware de manejo de errores
      next(error);
    }
  }

  /**
   * Refresca el token de autenticación
   * POST /api/auth/refresh
   * Requiere token válido (puede estar expirado)
   */
  static async refreshToken(req, res, next) {
    try {
      // Extraer token del header
      const authHeader = req.headers.authorization;
      const token = AuthService.extractTokenFromHeader(authHeader);

      if (!token) {
        return res.status(400).json({
          success: false,
          message: 'Token requerido para refresh',
          error: {
            code: 400,
            type: 'MISSING_TOKEN',
            timestamp: new Date().toISOString()
          }
        });
      }

      // Refrescar token usando AuthService
      const result = await AuthService.refreshToken(token);

      // Respuesta exitosa
      res.status(200).json(result);

    } catch (error) {
      // Manejar errores específicos
      if (error.statusCode === 401) {
        return res.status(401).json({
          success: false,
          message: error.message,
          error: {
            code: 401,
            type: error.code || 'TOKEN_ERROR',
            timestamp: new Date().toISOString()
          }
        });
      }

      if (error.statusCode === 404) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no encontrado',
          error: {
            code: 404,
            type: 'USER_NOT_FOUND',
            timestamp: new Date().toISOString()
          }
        });
      }

      // Error genérico - pasar al middleware de manejo de errores
      next(error);
    }
  }

  /**
   * Logout (invalidar token)
   * POST /api/auth/logout
   * Requiere autenticación (middleware authenticate)
   * 
   * Nota: Con JWT stateless, el logout real requeriría una blacklist de tokens.
   * Por ahora, solo confirmamos el logout exitoso.
   */
  static async logout(req, res, next) {
    try {
      // En una implementación completa, aquí se agregaría el token a una blacklist
      // Por ahora, solo confirmamos el logout

      res.status(200).json({
        success: true,
        message: 'Logout exitoso',
        data: {
          message: 'Token invalidado. Elimina el token del almacenamiento local.'
        }
      });

    } catch (error) {
      // Error genérico - pasar al middleware de manejo de errores
      next(error);
    }
  }

  /**
   * Verifica si un email está disponible
   * GET /api/auth/check-email?email=usuario@example.com
   */
  static async checkEmailAvailability(req, res, next) {
    try {
      const { email } = req.query;

      if (!email) {
        return res.status(400).json({
          success: false,
          message: 'Email es requerido',
          error: {
            code: 400,
            type: 'MISSING_EMAIL',
            timestamp: new Date().toISOString()
          }
        });
      }

      // Verificar si el email existe
      const emailExists = await UserService.emailExists(email);

      res.status(200).json({
        success: true,
        message: 'Verificación de email completada',
        data: {
          email,
          available: !emailExists,
          exists: emailExists
        }
      });

    } catch (error) {
      // Error genérico - pasar al middleware de manejo de errores
      next(error);
    }
  }

  /**
   * Obtiene información del token sin verificar completamente
   * GET /api/auth/token-info
   * Útil para debugging o información del cliente
   */
  static async getTokenInfo(req, res, next) {
    try {
      const authHeader = req.headers.authorization;
      const token = AuthService.extractTokenFromHeader(authHeader);

      if (!token) {
        return res.status(400).json({
          success: false,
          message: 'Token requerido',
          error: {
            code: 400,
            type: 'MISSING_TOKEN',
            timestamp: new Date().toISOString()
          }
        });
      }

      // Decodificar token sin verificar (solo para información)
      const decoded = AuthService.decodeToken(token);
      
      if (!decoded) {
        return res.status(400).json({
          success: false,
          message: 'Token con formato inválido',
          error: {
            code: 400,
            type: 'INVALID_TOKEN_FORMAT',
            timestamp: new Date().toISOString()
          }
        });
      }

      // Calcular información adicional
      const isExpired = AuthService.isTokenExpired(token);
      const timeRemaining = AuthService.getTokenTimeRemaining(token);

      res.status(200).json({
        success: true,
        message: 'Información del token obtenida',
        data: {
          userId: decoded.id,
          email: decoded.email,
          name: decoded.name,
          issuedAt: new Date(decoded.iat * 1000).toISOString(),
          expiresAt: new Date(decoded.exp * 1000).toISOString(),
          isExpired,
          timeRemainingSeconds: timeRemaining,
          timeRemainingHours: Math.round(timeRemaining / 3600 * 100) / 100
        }
      });

    } catch (error) {
      // Error genérico - pasar al middleware de manejo de errores
      next(error);
    }
  }
}

module.exports = AuthController;