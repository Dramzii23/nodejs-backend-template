const express = require("express");
const cors = require("cors");
const config = require("./config");
const UserService = require("./services/userService");

const app = express();

// Inicializar servicios
async function initializeServices() {
  try {
    console.log('Inicializando servicios...');
    await UserService.initialize();
    console.log('Servicios inicializados correctamente');
  } catch (error) {
    console.error('Error inicializando servicios:', error);
    process.exit(1);
  }
}

// Inicializar servicios al arrancar
initializeServices();
const PORT = config.server.port;

// Middleware mejorado
app.use(cors(config.cors));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Middleware de seguridad básico
app.use((req, res, next) => {
  // Headers de seguridad
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  next();
});

// Middleware de logging para desarrollo
if (config.server.isDevelopment) {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
  });
}

// Middleware de validación de JSON
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      message: "JSON inválido en el cuerpo de la petición",
      error: {
        code: 400,
        type: "INVALID_JSON",
      },
    });
  }
  next(err);
});

// Importar y configurar rutas de API
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

// Ruta de prueba mejorada
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Backend API Multi-Frontend funcionando correctamente",
    data: {
      version: "1.0.0",
      environment: config.server.env,
      timestamp: new Date().toISOString(),
      endpoints: {
        auth: "/api/auth",
        users: "/api/users",
        health: "/health",
      },
      availableRoutes: {
        auth: [
          "POST /api/auth/register",
          "POST /api/auth/login",
          "GET /api/auth/me",
          "POST /api/auth/refresh",
          "POST /api/auth/logout",
          "GET /api/auth/check-email",
          "GET /api/auth/token-info"
        ],
        users: [
          "GET /api/users",
          "GET /api/users/stats",
          "GET /api/users/profile",
          "PUT /api/users/profile",
          "GET /api/users/:userId/profile",
          "PUT /api/users/:userId/profile",
          "DELETE /api/users/:userId"
        ]
      },
      supportedClients: [
        "Web App (React)",
        "Mobile App (React Native)",
        "Desktop App (Electron)",
      ],
    },
  });
});

// Ruta de health check
app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Servidor saludable",
    data: {
      status: "healthy",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      memory: process.memoryUsage(),
      version: process.version,
    },
  });
});

// Middleware de manejo de errores mejorado
app.use((err, req, res, next) => {
  // Log del error con más detalles
  console.error("Error occurred:", {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString(),
  });

  // Determinar el código de estado
  let statusCode = err.statusCode || err.status || 500;

  // Mensajes de error específicos
  let message = "Error interno del servidor";
  if (statusCode === 400) message = "Solicitud inválida";
  if (statusCode === 401) message = "No autorizado";
  if (statusCode === 403) message = "Acceso prohibido";
  if (statusCode === 404) message = "Recurso no encontrado";
  if (statusCode === 422) message = "Datos de entrada inválidos";

  // Respuesta de error estructurada
  const errorResponse = {
    success: false,
    message: err.message || message,
    error: {
      code: statusCode,
      timestamp: new Date().toISOString(),
    },
  };

  // Incluir stack trace solo en desarrollo
  if (config.server.isDevelopment) {
    errorResponse.error.stack = err.stack;
    errorResponse.error.details = err.details || null;
  }

  res.status(statusCode).json(errorResponse);
});

// Manejo de rutas no encontradas
app.use("*", (req, res) => {
  res.status(404).json({
    success: false,
    message: "Ruta no encontrada",
  });
});

// Solo iniciar el servidor si no estamos en modo test
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en puerto ${PORT}`);
  });
}

module.exports = app;
