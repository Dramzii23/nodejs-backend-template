#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function setupProject() {
  console.log('🚀 Setting up your new Node.js backend project...\n');

  // Get project details
  const projectName = await question('Project name: ');
  const projectDescription = await question('Project description: ');
  const authorName = await question('Author name: ');
  const authorEmail = await question('Author email: ');

  // Update package.json
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  packageJson.name = projectName.toLowerCase().replace(/\s+/g, '-');
  packageJson.description = projectDescription;
  packageJson.author = `${authorName} <${authorEmail}>`;
  packageJson.version = '1.0.0';

  fs.writeFileSync('package.json', JSON.stringify(packageJson, null, 2));

  // Update README
  const readmeContent = `# ${projectName}

${projectDescription}

## 🚀 Quick Start

1. Install dependencies:
\`\`\`bash
npm install
\`\`\`

2. Configure environment:
\`\`\`bash
cp .env.example .env
# Edit .env with your configuration
\`\`\`

3. Start development server:
\`\`\`bash
npm run dev
\`\`\`

4. Run tests:
\`\`\`bash
npm test
\`\`\`

## 📋 Features

- ✅ JWT Authentication
- ✅ User Management
- ✅ Security Middleware
- ✅ Input Validation
- ✅ Error Handling
- ✅ Comprehensive Tests
- ✅ Multi-Frontend Support

## 🔧 API Endpoints

### Authentication
- \`POST /api/auth/register\` - Register user
- \`POST /api/auth/login\` - Login user
- \`GET /api/auth/me\` - Get current user

### Users
- \`GET /api/users\` - List users
- \`GET /api/users/profile\` - Get profile
- \`PUT /api/users/profile\` - Update profile

## 🛠️ Built With

- Node.js & Express
- JWT Authentication
- Joi Validation
- bcrypt Password Hashing
- Jest Testing Framework

## 👨‍💻 Author

${authorName} - ${authorEmail}

## 📄 License

MIT License
`;

  fs.writeFileSync('README.md', readmeContent);

  // Generate new JWT secret
  const crypto = require('crypto');
  const newJwtSecret = crypto.randomBytes(64).toString('hex');
  
  let envContent = fs.readFileSync('.env.example', 'utf8');
  envContent = envContent.replace(
    'JWT_SECRET=tu_jwt_secret_muy_seguro_aqui',
    `JWT_SECRET=${newJwtSecret}`
  );
  
  fs.writeFileSync('.env', envContent);

  // Clean up template files
  if (fs.existsSync('template-setup.md')) {
    fs.unlinkSync('template-setup.md');
  }
  if (fs.existsSync('setup-new-project.js')) {
    fs.unlinkSync('setup-new-project.js');
  }

  console.log('\n✅ Project setup complete!');
  console.log('\n🚀 Next steps:');
  console.log('1. npm install');
  console.log('2. npm run dev');
  console.log('3. Open http://localhost:3000');
  console.log('\n📚 Check README.md for more details');

  rl.close();
}

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

setupProject().catch(console.error);