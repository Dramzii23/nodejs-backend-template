require('dotenv').config();

const config = {
  // Configuración del servidor
  server: {
    port: process.env.PORT || 3000,
    env: process.env.NODE_ENV || 'development',
    isDevelopment: process.env.NODE_ENV === 'development',
    isProduction: process.env.NODE_ENV === 'production'
  },

  // URLs de frontends para CORS
  frontends: {
    web: process.env.WEB_APP_URL || 'http://localhost:3001',
    mobile: process.env.MOBILE_APP_URL || 'exp://localhost:19000'
  },

  // Configuración JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'fallback_secret_for_development',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h'
  },

  // Configuración de base de datos
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    name: process.env.DB_NAME || 'mobile_app_db',
    user: process.env.DB_USER || 'usuario',
    password: process.env.DB_PASSWORD || 'password'
  },

  // Configuración de seguridad
  security: {
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS) || 12,
    maxLoginAttempts: parseInt(process.env.MAX_LOGIN_ATTEMPTS) || 5,
    lockoutTime: parseInt(process.env.LOCKOUT_TIME) || 15 // minutos
  },

  // Configuración de CORS
  cors: {
    origin: [
      process.env.WEB_APP_URL || 'http://localhost:3001',
      'http://localhost:19006', // Expo web
      process.env.MOBILE_APP_URL || 'exp://localhost:19000'
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }
};

// Validación de configuración crítica
if (config.server.isProduction && config.jwt.secret === 'fallback_secret_for_development') {
  throw new Error('JWT_SECRET debe estar configurado en producción');
}

module.exports = config;