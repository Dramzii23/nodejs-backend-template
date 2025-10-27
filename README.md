# 🚀 Node.js Backend Template

[![CI/CD Pipeline](https://github.com/your-username/nodejs-backend-template/actions/workflows/ci.yml/badge.svg)](https://github.com/your-username/nodejs-backend-template/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen.svg)](https://nodejs.org/)
[![Test Coverage](https://img.shields.io/badge/coverage-95%25-brightgreen.svg)](https://github.com/your-username/nodejs-backend-template)

A production-ready Node.js backend template with JWT authentication, user management, and comprehensive testing.

## ✨ Features

- 🔐 **JWT Authentication** - Complete auth system with login, register, and token refresh
- 👤 **User Management** - CRUD operations with secure password handling
- 🛡️ **Security First** - CORS, input validation, error handling, and security headers
- 🧪 **Comprehensive Testing** - 95+ tests with Jest covering all functionality
- 📱 **Multi-Frontend Ready** - Configured for Web, Mobile, and Desktop clients
- 🏗️ **Scalable Architecture** - Modular structure following best practices
- 🔄 **Database Agnostic** - Easy to switch between different databases
- 📊 **Health Monitoring** - Built-in health checks and logging

## 🚀 Quick Start

### 1. Use This Template
```bash
# Option A: Use GitHub template (recommended)
# Click "Use this template" on GitHub

# Option B: Clone manually
git clone https://github.com/your-username/nodejs-backend-template.git my-project
cd my-project
```

### 2. Setup Project
```bash
# Run the setup script
node setup-new-project.js

# Or manually:
cp .env.example .env
# Edit .env with your configuration
```

### 3. Install & Run
```bash
npm install
npm run dev
```

### 4. Test Everything Works
```bash
npm test
```

## 📋 What's Included

### 🔐 Authentication System
- User registration with validation
- Secure login with JWT tokens
- Password hashing with bcrypt
- Token refresh functionality
- Protected routes middleware
- Logout functionality

### 👤 User Management
- User profile management
- Email uniqueness validation
- Secure password requirements
- User search and listing
- Account deletion

### 🛡️ Security Features
- CORS configuration for multi-frontend
- Input validation with Joi
- Error handling middleware
- Security headers
- JWT token verification
- Rate limiting ready

### 🗄️ Database Layer
- Abstract database service
- JSON file storage (development)
- Easy MongoDB/PostgreSQL integration
- CRUD operations
- Data validation

### 🧪 Testing Suite
- 95+ comprehensive tests
- Unit tests for all components
- Integration tests for APIs
- Controller and middleware tests
- Test coverage reporting
- Automated test running

## 📚 API Documentation

### Authentication Endpoints
```
POST /api/auth/register    - Register new user
POST /api/auth/login       - Login user
GET  /api/auth/me          - Get current user (protected)
POST /api/auth/refresh     - Refresh JWT token
POST /api/auth/logout      - Logout user (protected)
GET  /api/auth/check-email - Check email availability
GET  /api/auth/token-info  - Get token information
```

### User Endpoints
```
GET    /api/users           - List all users
GET    /api/users/stats     - Get user statistics
GET    /api/users/profile   - Get user profile (protected)
PUT    /api/users/profile   - Update profile (protected)
DELETE /api/users/:id       - Delete user account (protected)
```

### System Endpoints
```
GET /          - API information and available routes
GET /health    - Health check endpoint
```

## 🏗️ Project Structure

```
backend/
├── config/           # Configuration files
├── controllers/      # Request handlers
├── middleware/       # Custom middleware
├── models/          # Data models and validation
├── routes/          # API route definitions
├── services/        # Business logic layer
├── tests/           # Test suites
├── data/            # Database files (development)
├── server.js        # Application entry point
└── package.json     # Dependencies and scripts
```

## 🔧 Customization

### Adding New Features
1. **Model**: Create in `models/` with validation
2. **Service**: Add business logic in `services/`
3. **Controller**: Handle requests in `controllers/`
4. **Routes**: Define endpoints in `routes/`
5. **Tests**: Add comprehensive tests in `tests/`

### Database Integration
Replace `services/database.js` with your preferred database:
- MongoDB with Mongoose
- PostgreSQL with Sequelize
- MySQL with TypeORM
- Any other database

### Environment Configuration
Edit `.env` file:
```env
PORT=3000
NODE_ENV=development
JWT_SECRET=your-super-secure-secret
JWT_EXPIRES_IN=24h
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch

# Run specific test file
npm test -- tests/models/User.test.js
```

## 🚀 Deployment

### Environment Setup
1. Set `NODE_ENV=production`
2. Configure secure `JWT_SECRET`
3. Set up production database
4. Configure CORS for your domains

### Deployment Platforms
- **Vercel**: Serverless functions
- **Railway**: Full-stack deployment
- **Heroku**: Traditional hosting
- **AWS/GCP/Azure**: Cloud platforms
- **DigitalOcean**: VPS hosting

## 🎯 Perfect For

- 🌐 **Web Applications** - React, Vue, Angular frontends
- 📱 **Mobile Apps** - React Native, Flutter backends
- 💻 **Desktop Apps** - Electron application backends
- 🔌 **API Services** - Microservices and API-first development
- 🚀 **MVP Development** - Quick prototype to production
- 📚 **Learning Projects** - Best practices and patterns

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch
3. Add tests for new functionality
4. Ensure all tests pass
5. Submit a pull request

## 📄 License

MIT License - feel free to use this template for any project!

## 🙏 Acknowledgments

Built with modern Node.js best practices and battle-tested in production environments.

---

**Happy coding! 🚀**

If you find this template useful, please give it a ⭐ on GitHub!