# Contributing to Node.js Backend Template

Thank you for considering contributing to this project! 🎉

## 🚀 Quick Start for Contributors

1. **Fork** the repository
2. **Clone** your fork locally
3. **Install** dependencies: `npm install`
4. **Run tests** to ensure everything works: `npm test`
5. **Create** a new branch for your feature: `git checkout -b feature/amazing-feature`

## 🧪 Testing Requirements

- All new features **MUST** include tests
- Tests must pass: `npm test`
- Maintain or improve test coverage
- Follow existing test patterns

## 📝 Code Style

- Follow the existing code style
- Use meaningful variable and function names
- Add JSDoc comments for new functions
- Keep functions small and focused

## 🔧 Types of Contributions

### 🐛 Bug Fixes
- Fix issues in existing functionality
- Add tests to prevent regression
- Update documentation if needed

### ✨ New Features
- Add new endpoints or functionality
- Follow the existing architecture pattern:
  - Model → Service → Controller → Route
- Include comprehensive tests
- Update API documentation

### 📚 Documentation
- Improve README or other docs
- Add code comments
- Create usage examples

### 🧪 Tests
- Add missing test coverage
- Improve existing tests
- Add integration tests

## 📋 Pull Request Process

1. **Update** documentation for any new features
2. **Add tests** for new functionality
3. **Ensure** all tests pass
4. **Update** the README if needed
5. **Create** a clear PR description explaining your changes

## 🎯 Architecture Guidelines

### Adding New Models
```javascript
// models/NewModel.js
class NewModel {
  static validate(data) {
    // Joi validation
  }
  
  static async create(data) {
    // Creation logic
  }
}
```

### Adding New Services
```javascript
// services/newService.js
class NewService {
  static async someOperation(data) {
    // Business logic
  }
}
```

### Adding New Controllers
```javascript
// controllers/newController.js
class NewController {
  static async handleRequest(req, res, next) {
    try {
      // Request handling
    } catch (error) {
      next(error);
    }
  }
}
```

### Adding New Routes
```javascript
// routes/new.js
router.get('/endpoint', middleware, controller.method);
```

## 🚫 What NOT to Include

- Breaking changes without discussion
- Features that don't fit the template's purpose
- Code without tests
- Hardcoded credentials or secrets
- Dependencies that significantly increase bundle size

## 🤝 Code of Conduct

- Be respectful and inclusive
- Help others learn and grow
- Focus on constructive feedback
- Keep discussions professional

## 🆘 Getting Help

- Open an issue for questions
- Check existing issues first
- Provide clear reproduction steps for bugs
- Include relevant code snippets

## 🏷️ Issue Labels

- `bug` - Something isn't working
- `enhancement` - New feature or request
- `documentation` - Improvements to docs
- `good first issue` - Good for newcomers
- `help wanted` - Extra attention needed

Thank you for contributing! 🙏