const express = require('express');
const AuthController = require('../controllers/authController');
const { authenticate, optionalAuth, logUserActivity } = require('../middleware/auth');

const router = express.Router();

/**
 * Rutas de autenticación
 * Base URL: /api/auth
 */

/**
 * @route   POST /api/auth/register
 * @desc    Registrar nuevo usuario
 * @access  Public
 * @body    { name, email, password }
 */
router.post('/register', AuthController.register);

/**
 * @route   POST /api/auth/login
 * @desc    Autenticar usuario y obtener token
 * @access  Public
 * @body    { email, password }
 */
router.post('/login', AuthController.login);

/**
 * @route   GET /api/auth/me
 * @desc    Obtener información del usuario actual
 * @access  Private (requiere token)
 * @headers Authorization: Bearer <token>
 */
router.get('/me', authenticate, logUserActivity, AuthController.getCurrentUser);

/**
 * @route   POST /api/auth/refresh
 * @desc    Refrescar token de autenticación
 * @access  Public (requiere token válido o expirado)
 * @headers Authorization: Bearer <token>
 */
router.post('/refresh', AuthController.refreshToken);

/**
 * @route   POST /api/auth/logout
 * @desc    Cerrar sesión (invalidar token)
 * @access  Private (requiere token)
 * @headers Authorization: Bearer <token>
 */
router.post('/logout', authenticate, logUserActivity, AuthController.logout);

/**
 * @route   GET /api/auth/check-email
 * @desc    Verificar disponibilidad de email
 * @access  Public
 * @query   email=usuario@example.com
 */
router.get('/check-email', AuthController.checkEmailAvailability);

/**
 * @route   GET /api/auth/token-info
 * @desc    Obtener información del token (para debugging)
 * @access  Public (requiere token)
 * @headers Authorization: Bearer <token>
 */
router.get('/token-info', AuthController.getTokenInfo);

module.exports = router;