const AuthService = require('../services/authService');

/**
 * Middleware de autenticación JWT
 * Verifica tokens JWT y extrae información del usuario
 */

/**
 * Middleware principal de autenticación
 * Verifica el token JWT y agrega información del usuario a req.user
 */
const authenticate = async (req, res, next) => {
  try {
    // Extraer token del header Authorization
    const authHeader = req.headers.authorization;
    const token = AuthService.extractTokenFromHeader(authHeader);
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Token de acceso requerido',
        error: {
          code: 401,
          type: 'MISSING_TOKEN',
          timestamp: new Date().toISOString()
        }
      });
    }
    
    // Verificar formato del token
    if (!AuthService.isValidTokenFormat(token)) {
      return res.status(401).json({
        success: false,
        message: 'Formato de token inválido',
        error: {
          code: 401,
          type: 'INVALID_TOKEN_FORMAT',
          timestamp: new Date().toISOString()
        }
      });
    }
    
    // Verificar y decodificar token
    const decoded = AuthService.verifyToken(token);
    
    // Agregar información del usuario a la request
    req.user = {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name,
      iat: decoded.iat,
      exp: decoded.exp
    };
    
    // Agregar token a la request para uso posterior
    req.token = token;
    
    next();
  } catch (error) {
    // Manejar diferentes tipos de errores de token
    let statusCode = 401;
    let message = 'Error de autenticación';
    let errorType = 'AUTH_ERROR';
    
    if (error.code === 'TOKEN_EXPIRED') {
      message = 'Token expirado';
      errorType = 'TOKEN_EXPIRED';
    } else if (error.code === 'INVALID_TOKEN') {
      message = 'Token inválido';
      errorType = 'INVALID_TOKEN';
    } else if (error.code === 'TOKEN_NOT_ACTIVE') {
      message = 'Token no válido aún';
      errorType = 'TOKEN_NOT_ACTIVE';
    }
    
    return res.status(statusCode).json({
      success: false,
      message,
      error: {
        code: statusCode,
        type: errorType,
        timestamp: new Date().toISOString()
      }
    });
  }
};

/**
 * Middleware de autenticación opcional
 * Similar a authenticate pero no falla si no hay token
 * Útil para rutas que pueden funcionar con o sin autenticación
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = AuthService.extractTokenFromHeader(authHeader);
    
    if (!token) {
      // No hay token, continuar sin usuario
      req.user = null;
      req.token = null;
      return next();
    }
    
    if (!AuthService.isValidTokenFormat(token)) {
      // Token con formato inválido, continuar sin usuario
      req.user = null;
      req.token = null;
      return next();
    }
    
    try {
      const decoded = AuthService.verifyToken(token);
      req.user = {
        id: decoded.id,
        email: decoded.email,
        name: decoded.name,
        iat: decoded.iat,
        exp: decoded.exp
      };
      req.token = token;
    } catch (tokenError) {
      // Token inválido o expirado, continuar sin usuario
      req.user = null;
      req.token = null;
    }
    
    next();
  } catch (error) {
    // En caso de error inesperado, continuar sin usuario
    req.user = null;
    req.token = null;
    next();
  }
};

/**
 * Middleware para verificar roles específicos
 * Debe usarse después del middleware authenticate
 */
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Autenticación requerida',
        error: {
          code: 401,
          type: 'AUTHENTICATION_REQUIRED',
          timestamp: new Date().toISOString()
        }
      });
    }
    
    // Por ahora no implementamos roles, pero la estructura está lista
    // En el futuro se puede agregar req.user.role y verificar aquí
    
    next();
  };
};

/**
 * Middleware para verificar que el usuario sea el propietario del recurso
 * Compara req.user.id con req.params.userId
 */
const requireOwnership = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Autenticación requerida',
      error: {
        code: 401,
        type: 'AUTHENTICATION_REQUIRED',
        timestamp: new Date().toISOString()
      }
    });
  }
  
  const resourceUserId = req.params.userId || req.params.id;
  
  if (!resourceUserId) {
    return res.status(400).json({
      success: false,
      message: 'ID de usuario requerido en la URL',
      error: {
        code: 400,
        type: 'MISSING_USER_ID',
        timestamp: new Date().toISOString()
      }
    });
  }
  
  if (req.user.id !== resourceUserId) {
    return res.status(403).json({
      success: false,
      message: 'No tienes permisos para acceder a este recurso',
      error: {
        code: 403,
        type: 'INSUFFICIENT_PERMISSIONS',
        timestamp: new Date().toISOString()
      }
    });
  }
  
  next();
};

/**
 * Middleware para refrescar token automáticamente si está próximo a expirar
 * Agrega el nuevo token al header de respuesta si es necesario
 */
const autoRefreshToken = async (req, res, next) => {
  try {
    if (!req.token || !req.user) {
      return next();
    }
    
    // Verificar si el token expira en menos de 1 hora (3600 segundos)
    const timeRemaining = AuthService.getTokenTimeRemaining(req.token);
    
    if (timeRemaining > 0 && timeRemaining < 3600) {
      try {
        const refreshResult = await AuthService.refreshToken(req.token);
        
        // Agregar nuevo token al header de respuesta
        res.setHeader('X-New-Token', refreshResult.data.token);
        res.setHeader('X-Token-Refreshed', 'true');
        
        // Actualizar token en la request para otros middlewares
        req.token = refreshResult.data.token;
      } catch (refreshError) {
        // Si falla el refresh, continuar con el token actual
        console.warn('Error al refrescar token automáticamente:', refreshError.message);
      }
    }
    
    next();
  } catch (error) {
    // En caso de error, continuar sin refrescar
    next();
  }
};

/**
 * Middleware para logging de actividad de usuarios autenticados
 */
const logUserActivity = (req, res, next) => {
  if (req.user) {
    console.log(`[${new Date().toISOString()}] Usuario ${req.user.email} (${req.user.id}) accedió a ${req.method} ${req.path}`);
  }
  next();
};

/**
 * Middleware para verificar que el token no esté en una lista negra
 * (Para implementación futura de logout/revocación de tokens)
 */
const checkTokenBlacklist = async (req, res, next) => {
  // Por ahora solo pasa, pero en el futuro se puede implementar
  // una lista negra de tokens revocados
  next();
};

module.exports = {
  authenticate,
  optionalAuth,
  requireRole,
  requireOwnership,
  autoRefreshToken,
  logUserActivity,
  checkTokenBlacklist
};