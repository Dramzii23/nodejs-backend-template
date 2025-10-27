const express = require('express');
const UserService = require('../services/userService');
const { authenticate, requireOwnership, logUserActivity } = require('../middleware/auth');

const router = express.Router();

/**
 * Rutas de usuarios
 * Base URL: /api/users
 */

/**
 * @route   GET /api/users/profile
 * @desc    Obtener perfil del usuario actual
 * @access  Private (requiere token)
 * @headers Authorization: Bearer <token>
 */
router.get('/profile', authenticate, logUserActivity, async (req, res, next) => {
  try {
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

    res.status(200).json({
      success: true,
      message: 'Perfil obtenido exitosamente',
      data: {
        user
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/users/profile
 * @desc    Actualizar perfil del usuario actual
 * @access  Private (requiere token)
 * @headers Authorization: Bearer <token>
 * @body    { name?, email? }
 */
router.put('/profile', authenticate, logUserActivity, async (req, res, next) => {
  try {
    const { name, email } = req.body;
    const updateData = {};
    
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No hay datos para actualizar',
        error: {
          code: 400,
          type: 'NO_UPDATE_DATA',
          timestamp: new Date().toISOString()
        }
      });
    }

    const updatedUser = await UserService.updateUserProfile(req.user.id, updateData);
    
    if (!updatedUser) {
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

    res.status(200).json({
      success: true,
      message: 'Perfil actualizado exitosamente',
      data: {
        user: updatedUser
      }
    });

  } catch (error) {
    if (error.statusCode === 422) {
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

    next(error);
  }
});

/**
 * @route   GET /api/users/:userId/profile
 * @desc    Obtener perfil de usuario específico (solo el propietario)
 * @access  Private (requiere token y ser propietario)
 * @headers Authorization: Bearer <token>
 * @params  userId
 */
router.get('/:userId/profile', authenticate, requireOwnership, logUserActivity, async (req, res, next) => {
  try {
    const user = await UserService.findUserById(req.params.userId);
    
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

    res.status(200).json({
      success: true,
      message: 'Perfil obtenido exitosamente',
      data: {
        user
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/users/:userId/profile
 * @desc    Actualizar perfil de usuario específico (solo el propietario)
 * @access  Private (requiere token y ser propietario)
 * @headers Authorization: Bearer <token>
 * @params  userId
 * @body    { name?, email? }
 */
router.put('/:userId/profile', authenticate, requireOwnership, logUserActivity, async (req, res, next) => {
  try {
    const { name, email } = req.body;
    const updateData = {};
    
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No hay datos para actualizar',
        error: {
          code: 400,
          type: 'NO_UPDATE_DATA',
          timestamp: new Date().toISOString()
        }
      });
    }

    const updatedUser = await UserService.updateUserProfile(req.params.userId, updateData);
    
    if (!updatedUser) {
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

    res.status(200).json({
      success: true,
      message: 'Perfil actualizado exitosamente',
      data: {
        user: updatedUser
      }
    });

  } catch (error) {
    if (error.statusCode === 422) {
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

    next(error);
  }
});

/**
 * @route   DELETE /api/users/:userId
 * @desc    Eliminar cuenta de usuario (solo el propietario)
 * @access  Private (requiere token y ser propietario)
 * @headers Authorization: Bearer <token>
 * @params  userId
 */
router.delete('/:userId', authenticate, requireOwnership, logUserActivity, async (req, res, next) => {
  try {
    const deleted = await UserService.deleteUser(req.params.userId);
    
    if (!deleted) {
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

    res.status(200).json({
      success: true,
      message: 'Cuenta eliminada exitosamente',
      data: {
        message: 'Tu cuenta ha sido eliminada permanentemente'
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/users
 * @desc    Obtener lista de todos los usuarios (sin contraseñas)
 * @access  Public (para desarrollo/testing)
 * @query   ?search=nombre (opcional)
 */
router.get('/', async (req, res, next) => {
  try {
    const { search } = req.query;
    let users;

    if (search) {
      // Buscar usuarios por criterio
      users = await UserService.searchUsers({ name: search });
    } else {
      // Obtener todos los usuarios
      users = await UserService.getAllUsers();
    }

    // Obtener estadísticas adicionales
    const stats = await UserService.getUserStats();

    res.status(200).json({
      success: true,
      message: 'Lista de usuarios obtenida exitosamente',
      data: {
        users,
        count: users.length,
        stats
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/users/stats
 * @desc    Obtener estadísticas de usuarios
 * @access  Public (para desarrollo/testing)
 */
router.get('/stats', async (req, res, next) => {
  try {
    const stats = await UserService.getUserStats();

    res.status(200).json({
      success: true,
      message: 'Estadísticas obtenidas exitosamente',
      data: {
        stats
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;