# IOCL Intern Portal - Technical Documentation

## 📋 Table of Contents
1. [System Architecture](#system-architecture)
2. [Technology Stack](#technology-stack)
3. [Frontend Architecture](#frontend-architecture)
4. [Backend Architecture](#backend-architecture)
5. [Database Design](#database-design)
6. [API Documentation](#api-documentation)
7. [Security Implementation](#security-implementation)
8. [Deployment Guide](#deployment-guide)
9. [System Requirements](#system-requirements)
10. [Maintenance & Monitoring](#maintenance--monitoring)

---

## 🏗️ System Architecture

### 🌐 Overall Architecture
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │    Database     │
│   (React)       │◄──►│   (Node.js)     │◄──►│   (MongoDB)     │
│                 │    │                 │    │                 │
│ - User Interface│    │ - API Server    │    │ - Data Storage  │
│ - State Mgmt    │    │ - Business Logic│    │ - Collections   │
│ - Routing       │    │ - Authentication│    │ - Indexes       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Email Service │    │   File Storage  │    │   Logging       │
│   (SMTP)        │    │   (Local/Cloud) │    │   (Winston)     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### 🔄 Data Flow
1. **User Request** → Frontend React Components
2. **API Call** → Backend Express.js Server
3. **Authentication** → JWT Token Validation
4. **Business Logic** → Route Handlers & Services
5. **Data Access** → Mongoose ODM → MongoDB
6. **Response** → JSON API Response → Frontend
7. **State Update** → React State Management

---

## 🛠️ Technology Stack

### 🎨 Frontend Technologies
| Technology | Version | Purpose | Description |
|------------|---------|---------|-------------|
| **React** | 18.2.0 | UI Framework | Component-based user interface |
| **TypeScript** | 5.0.0 | Language | Type-safe JavaScript development |
| **Vite** | 4.4.0 | Build Tool | Fast development and building |
| **Tailwind CSS** | 3.3.0 | Styling | Utility-first CSS framework |
| **React Router** | 6.8.0 | Routing | Client-side navigation |
| **Axios** | 1.4.0 | HTTP Client | API communication |
| **React Hook Form** | 7.45.0 | Form Management | Form handling and validation |
| **Zod** | 3.21.0 | Validation | Schema validation library |

### ⚙️ Backend Technologies
| Technology | Version | Purpose | Description |
|------------|---------|---------|-------------|
| **Node.js** | 18.17.0 | Runtime | JavaScript server environment |
| **Express.js** | 4.18.0 | Web Framework | HTTP server and routing |
| **TypeScript** | 5.0.0 | Language | Type-safe development |
| **Mongoose** | 7.5.0 | ODM | MongoDB object modeling |
| **JWT** | 9.0.0 | Authentication | JSON Web Token handling |
| **Bcrypt** | 5.1.0 | Security | Password hashing |
| **Multer** | 1.4.5 | File Upload | Multipart form handling |
| **Nodemailer** | 6.9.0 | Email | SMTP email sending |
| **Winston** | 3.10.0 | Logging | Application logging |
| **Zod** | 3.21.0 | Validation | Request validation |

### 🗄️ Database Technologies
| Technology | Version | Purpose | Description |
|------------|---------|---------|-------------|
| **MongoDB** | 6.0.0 | Database | NoSQL document database |
| **Mongoose** | 7.5.0 | ODM | MongoDB object modeling |
| **MongoDB Atlas** | Cloud | Hosting | Cloud database service |

### 🚀 Development Tools
| Tool | Version | Purpose | Description |
|------|---------|---------|-------------|
| **Git** | 2.40.0 | Version Control | Source code management |
| **npm** | 9.6.0 | Package Manager | Dependency management |
| **TypeScript Compiler** | 5.0.0 | Compilation | TS to JS compilation |
| **ESLint** | 8.45.0 | Code Quality | JavaScript linting |
| **Prettier** | 2.8.0 | Code Formatting | Code style formatting |

---

## 🎨 Frontend Architecture

### 📁 Project Structure
```
project/src/
├── components/           # Reusable UI components
│   ├── common/          # Shared components
│   ├── forms/           # Form components
│   ├── layout/          # Layout components
│   └── pages/           # Page-specific components
├── hooks/               # Custom React hooks
├── services/            # API service functions
├── utils/               # Utility functions
├── types/               # TypeScript type definitions
├── constants/           # Application constants
├── styles/              # CSS and styling files
└── App.tsx              # Main application component
```

### 🔧 Key Components

#### **1. Authentication Components**
- `LoginForm`: User login interface
- `ProtectedRoute`: Route protection wrapper
- `AuthContext`: Authentication state management

#### **2. Dashboard Components**
- `InternDashboard`: Intern-specific dashboard
- `MentorDashboard`: Mentor-specific dashboard
- `HODDashboard`: HOD-specific dashboard
- `AdminDashboard`: Admin system dashboard

#### **3. Form Components**
- `AddInternDetails`: Intern application form
- `DepartmentsMentors`: Mentor assignment form
- `TaskAssignment`: Task creation form
- `MeetingScheduler`: Meeting scheduling form

#### **4. Display Components**
- `TrackApplication`: Application status display
- `SendCompletionCertificates`: Certificate management
- `MentorRequests`: Mentor request management

### 🎯 State Management
- **React Context**: Global state (authentication, user info)
- **Local State**: Component-specific state using `useState`
- **Form State**: Form data management using React Hook Form
- **API State**: Server data caching and management

### 🚦 Routing Structure
```typescript
// Main routes
/                    → Home/Landing page
/login               → User authentication
/dashboard           → Role-based dashboard
/interns             → Intern management
/mentors             → Mentor management
/applications        → Application tracking
/tasks               → Task management
/meetings            → Meeting management
/documents           → Document generation
/admin               → Administrative functions
```

---

## ⚙️ Backend Architecture

### 📁 Project Structure
```
project/backend/src/
├── config/              # Configuration files
│   ├── database.ts      # Database connection
│   ├── logger.ts        # Logging configuration
│   └── env.ts           # Environment variables
├── controllers/         # Business logic handlers
├── middleware/          # Express middleware
│   ├── auth.ts          # Authentication middleware
│   ├── validation.ts    # Request validation
│   └── errorHandler.ts  # Error handling
├── models/              # Database models
├── routes/              # API route definitions
├── services/            # Business logic services
├── types/               # TypeScript type definitions
├── utils/               # Utility functions
└── server.ts            # Main server file
```

### 🔧 Key Components

#### **1. Authentication System**
```typescript
// JWT-based authentication
- Token generation and validation
- Password hashing with bcrypt
- Role-based access control
- Session management
```

#### **2. API Routes**
```typescript
// RESTful API endpoints
- /api/auth/*          → Authentication routes
- /api/interns/*       → Intern management
- /api/mentors/*       → Mentor management
- /api/tasks/*         → Task management
- /api/meetings/*      → Meeting management
- /api/documents/*     → Document generation
- /api/email/*         → Email services
```

#### **3. Middleware Stack**
```typescript
// Request processing pipeline
1. CORS handling
2. Request parsing
3. Authentication
4. Authorization
5. Validation
6. Business logic
7. Response formatting
8. Error handling
```

### 🗄️ Database Models

#### **Core Models**
```typescript
// User Management
- User: User account information
- Intern: Intern-specific data
- Mentor: Mentor information
- HOD: Department head data

// Business Logic
- Application: Intern applications
- Assignment: Mentor-intern assignments
- Task: Assigned tasks
- Meeting: Scheduled meetings
- Project: Intern projects
- Feedback: Performance feedback

// Document Management
- MentorRequest: Mentor assignment requests
- NOCRequest: No Objection Certificate requests
- PasswordResetToken: Password reset tokens
```

---

## 🗄️ Database Design

### 📊 Database Schema

#### **User Collection**
```typescript
{
  _id: ObjectId,
  username: String,        // Unique username
  email: String,           // User email
  password: String,        // Hashed password
  role: String,            // User role (INTERN, MENTOR, HOD, ADMIN)
  empId: String,           // Employee ID
  name: String,            // Full name
  department: String,      // Department
  isActive: Boolean,       // Account status
  createdAt: Date,         // Account creation date
  updatedAt: Date          // Last update date
}
```

#### **Intern Collection**
```typescript
{
  _id: ObjectId,
  internId: String,        // Unique intern ID (IOCL-123456)
  name: String,            // Intern name
  email: String,           // Contact email
  phone: String,           // Contact phone
  institute: String,       // College/University
  course: String,          // Course of study
  semester: Number,        // Current semester
  department: String,      // Assigned department
  startDate: Date,         // Internship start date
  endDate: Date,           // Internship end date
  status: String,          // Application status
  documents: Object,       // Uploaded documents
  createdAt: Date,         // Application date
  updatedAt: Date          // Last update date
}
```

#### **Assignment Collection**
```typescript
{
  _id: ObjectId,
  internId: ObjectId,      // Reference to Intern
  mentorId: ObjectId,      // Reference to Mentor
  department: String,      // Department
  assignedAt: Date,        // Assignment date
  isActive: Boolean,       // Assignment status
  createdAt: Date,         // Record creation date
  updatedAt: Date          // Last update date
}
```

### 🔗 Relationships
- **One-to-Many**: Mentor → Interns (through Assignment)
- **One-to-Many**: Intern → Tasks, Meetings, Projects
- **One-to-One**: Intern → Application
- **Many-to-Many**: Intern ↔ Mentor (through Assignment)

### 📈 Indexes
```typescript
// Performance optimization indexes
- internId: 1              // Fast intern lookups
- mentorId: 1              // Fast mentor lookups
- department: 1             // Department filtering
- status: 1                // Status filtering
- createdAt: -1             // Recent records first
- username: 1               // Fast user lookups
```

---

## 🔌 API Documentation

### 🔐 Authentication Endpoints

#### **POST /api/auth/login**
```typescript
// Request
{
  username: string,
  password: string
}

// Response
{
  success: boolean,
  data: {
    token: string,
    user: {
      _id: string,
      username: string,
      role: string,
      name: string,
      department: string
    }
  }
}
```

#### **POST /api/auth/forgot-password**
```typescript
// Request
{
  username: string
}

// Response
{
  success: boolean,
  message: string
}
```

### 👥 Intern Management Endpoints

#### **GET /api/interns**
```typescript
// Query Parameters
{
  department?: string,
  status?: string,
  mentorId?: string,
  page?: number,
  limit?: number
}

// Response
{
  success: boolean,
  data: {
    interns: Array<Intern>,
    pagination: {
      page: number,
      limit: number,
      total: number,
      pages: number
    }
  }
}
```

#### **DELETE /api/interns/:id?hardDelete=true**
```typescript
// Hard delete intern and all related data
// Response
{
  success: boolean,
  message: string,
  deletedData: {
    tasks: number,
    meetings: number,
    assignments: number,
    applications: number,
    feedback: number,
    projects: number,
    mentorRequests: number,
    nocRequests: number,
    users: number,
    passwordTokens: number
  }
}
```

### 📧 Email Service Endpoints

#### **POST /api/email/confirmation-letter**
```typescript
// Request
{
  internId: string,
  college: string,
  startDate: string,
  endDate: string,
  logo: string,           // Base64 encoded
  signature: string,      // Base64 encoded
  stamp: string          // Base64 encoded
}

// Response
{
  success: boolean,
  message: string,
  emailId: string
}
```

---

## 🔒 Security Implementation

### 🛡️ Security Features

#### **1. Authentication Security**
```typescript
// JWT Token Security
- Secret key rotation
- Token expiration (24 hours)
- Refresh token mechanism
- Secure token storage

// Password Security
- Bcrypt hashing (salt rounds: 12)
- Minimum password requirements
- Password history tracking
- Account lockout after failed attempts
```

#### **2. Authorization Security**
```typescript
// Role-based Access Control (RBAC)
- INTERN: Basic access to own data
- MENTOR: Access to assigned interns
- HOD: Department-level access
- ADMIN: Full system access

// Route Protection
- Authentication middleware
- Authorization middleware
- Input validation
- SQL injection prevention
```

#### **3. Data Security**
```typescript
// Data Protection
- Input sanitization
- XSS prevention
- CSRF protection
- Data encryption at rest
- Secure communication (HTTPS)
```

### 🔐 Security Headers
```typescript
// Security middleware
app.use(helmet());                    // Security headers
app.use(cors({                        // CORS configuration
  origin: process.env.FRONTEND_URL,
  credentials: true
}));
app.use(express.json({ limit: '10mb' })); // Request size limit
```

---

## 🚀 Deployment Guide

### 🌐 Production Deployment

#### **1. Environment Setup**
```bash
# Required environment variables
NODE_ENV=production
PORT=3001
MONGO_URI=mongodb://your-mongodb-uri
JWT_SECRET=your-super-secret-jwt-key
SMTP_HOST=your-smtp-host
SMTP_PORT=587
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password
FRONTEND_URL=https://your-frontend-domain.com
```

#### **2. Server Requirements**
```bash
# Minimum server specifications
- CPU: 2 cores
- RAM: 4GB
- Storage: 50GB SSD
- OS: Ubuntu 20.04 LTS or CentOS 8
- Node.js: 18.17.0 or higher
- MongoDB: 6.0.0 or higher
```

#### **3. Deployment Steps**
```bash
# 1. Clone repository
git clone https://github.com/your-org/iocl-intern-portal.git

# 2. Install dependencies
cd iocl-intern-portal/backend
npm install --production

# 3. Build application
npm run build

# 4. Start production server
npm start

# 5. Frontend deployment
cd ../frontend
npm install --production
npm run build
# Deploy dist/ folder to web server
```

#### **4. Process Management**
```bash
# Using PM2 for process management
npm install -g pm2
pm2 start dist/server.js --name "iocl-portal"
pm2 startup
pm2 save
```

### 🐳 Docker Deployment

#### **Dockerfile**
```dockerfile
# Backend Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3001
CMD ["npm", "start"]
```

#### **Docker Compose**
```yaml
version: '3.8'
services:
  backend:
    build: ./backend
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - MONGO_URI=mongodb://mongo:27017/iocl-portal
    depends_on:
      - mongo
    restart: unless-stopped

  mongo:
    image: mongo:6.0
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db
    restart: unless-stopped

volumes:
  mongo-data:
```

---

## 💻 System Requirements

### 🖥️ Development Environment
```bash
# Required software
- Node.js: 18.17.0 or higher
- npm: 9.6.0 or higher
- MongoDB: 6.0.0 or higher
- Git: 2.40.0 or higher
- Code Editor: VS Code recommended

# Browser support
- Chrome: 90+
- Firefox: 88+
- Safari: 14+
- Edge: 90+
```

### 🖥️ Production Environment
```bash
# Server requirements
- Operating System: Linux (Ubuntu 20.04+ or CentOS 8+)
- CPU: 2+ cores (4+ recommended)
- RAM: 4GB+ (8GB recommended)
- Storage: 50GB+ SSD
- Network: Stable internet connection

# Database requirements
- MongoDB: 6.0.0 or higher
- Storage: 100GB+ (depending on data volume)
- Backup: Daily automated backups
- Monitoring: Database performance monitoring
```

### 📱 Client Requirements
```bash
# Minimum client specifications
- Browser: Modern browser with ES6 support
- JavaScript: Enabled
- Cookies: Enabled
- Network: Stable internet connection
- Screen: 1024x768 minimum resolution
```

---

## 🔧 Maintenance & Monitoring

### 📊 System Monitoring

#### **1. Application Monitoring**
```typescript
// Health check endpoints
GET /api/health          → Basic health status
GET /api/health/db       → Database connection status
GET /api/health/email    → Email service status
GET /api/metrics         → System performance metrics
```

#### **2. Logging Strategy**
```typescript
// Winston logging configuration
- Error logging: All errors with stack traces
- Access logging: All API requests
- Performance logging: Response times
- Security logging: Authentication attempts
- Business logging: Important business events
```

#### **3. Performance Monitoring**
```typescript
// Key metrics to monitor
- API response times
- Database query performance
- Memory usage
- CPU utilization
- Disk I/O
- Network latency
```

### 🛠️ Maintenance Tasks

#### **1. Daily Tasks**
```bash
# System health checks
- Check application status
- Monitor error logs
- Verify database connectivity
- Check email service status
```

#### **2. Weekly Tasks**
```bash
# Performance optimization
- Analyze slow queries
- Review error patterns
- Check disk space usage
- Monitor user activity
```

#### **3. Monthly Tasks**
```bash
# System maintenance
- Database optimization
- Log file cleanup
- Security updates
- Performance review
- Backup verification
```

### 🔄 Backup Strategy

#### **1. Database Backups**
```bash
# Automated daily backups
- Full database backup
- Incremental backup
- Point-in-time recovery
- Backup verification
- Offsite storage
```

#### **2. Application Backups**
```bash
# Code and configuration backups
- Source code repository
- Configuration files
- Environment variables
- SSL certificates
- Custom assets
```

---

## 📋 Dependencies Summary

### 📦 Frontend Dependencies
```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.8.0",
    "axios": "^1.4.0",
    "react-hook-form": "^7.45.0",
    "zod": "^3.21.0",
    "tailwindcss": "^3.3.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.0.0",
    "typescript": "^5.0.0",
    "vite": "^4.4.0"
  }
}
```

### 📦 Backend Dependencies
```json
{
  "dependencies": {
    "express": "^4.18.0",
    "mongoose": "^7.5.0",
    "jsonwebtoken": "^9.0.0",
    "bcrypt": "^5.1.0",
    "multer": "^1.4.5",
    "nodemailer": "^6.9.0",
    "winston": "^3.10.0",
    "zod": "^3.21.0"
  },
  "devDependencies": {
    "@types/express": "^4.17.0",
    "@types/node": "^18.17.0",
    "typescript": "^5.0.0",
    "ts-node": "^10.9.0"
  }
}
```

---

## 🎯 Conclusion

The IOCL Intern Portal is built with modern, scalable technologies that ensure:
- **Reliability**: Robust error handling and monitoring
- **Security**: Comprehensive security measures
- **Performance**: Optimized database queries and caching
- **Scalability**: Modular architecture for easy expansion
- **Maintainability**: Clean code structure and documentation

### 🚀 Future Enhancements
- **Real-time Features**: WebSocket integration for live updates
- **Mobile App**: React Native mobile application
- **Advanced Analytics**: Business intelligence dashboard
- **API Gateway**: Microservices architecture
- **Cloud Deployment**: AWS/Azure cloud infrastructure

---

**Document Version**: 1.0  
**Last Updated**: August 2025  
**Maintained By**: IOCL IT Development Team  
**Contact**: dev-team@indianoil.in
