# 🎓 LMS API - Learning Management System

NestJS + Prisma + PostgreSQL backend API

## 🚀 Quick Start

### Local Development
```bash
# Install
npm install

# Setup database
npx prisma migrate dev
npx prisma generate

# Run
npm run start:dev
```

**Swagger:** http://localhost:3000/api/docs

### Docker
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop
docker-compose down
```

## 📋 Environment Variables

Create `.env`:
```env
DATABASE_URL=postgresql://postgres:postgres123@localhost:5432/lms_db
JWT_ACCESS_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-password
EMAIL_FROM=noreply@lms.com
```

## 📚 API Endpoints

### Auth
- POST `/api/auth/register` - Register
- POST `/api/auth/login` - Login
- GET `/api/auth/verify-email` - Verify email
- POST `/api/auth/refresh` - Refresh token
- POST `/api/auth/logout` - Logout
- GET `/api/auth/me` - Current user

### Users
- GET `/api/users` - All users (ADMIN)
- GET `/api/users/mentors` - All mentors
- GET `/api/users/profile` - My profile
- PATCH `/api/users/profile` - Update profile
- PATCH `/api/users/change-password` - Change password
- PATCH `/api/users/mentor-profile` - Update mentor profile (MENTOR)

### Courses
- POST `/api/courses` - Create course (MENTOR, ADMIN)
- GET `/api/courses?page=1&limit=10` - All courses (with pagination)
- GET `/api/courses/my-courses` - My courses
- GET `/api/courses/:id` - Get course
- PATCH `/api/courses/:id` - Update course
- DELETE `/api/courses/:id` - Delete course
- POST `/api/courses/:id/purchase` - Purchase course
- POST `/api/courses/:id/rating` - Add rating
- POST `/api/courses/:id/assign` - Assign course (ADMIN)

### Course Categories
- POST `/api/course-categories` - Create category
- GET `/api/course-categories` - All categories
- GET `/api/course-categories/:id` - Get category
- PATCH `/api/course-categories/:id` - Update category
- DELETE `/api/course-categories/:id` - Delete category

### Lessons
- POST `/api/lessons/groups` - Create lesson group (MENTOR, ADMIN)
- GET `/api/lessons/groups/course/:courseId` - Course groups
- POST `/api/lessons` - Create lesson (MENTOR, ADMIN)
- GET `/api/lessons/:id` - Get lesson
- PATCH `/api/lessons/:id` - Update lesson
- DELETE `/api/lessons/:id` - Delete lesson
- POST `/api/lessons/:id/view` - Mark as viewed
- POST `/api/lessons/:id/files` - Add file (MENTOR, ADMIN)
- GET `/api/lessons/:id/files` - Get files

### Homework
- POST `/api/homework` - Create homework (MENTOR, ADMIN)
- GET `/api/homework/lesson/:lessonId` - Lesson homeworks
- GET `/api/homework/:id` - Get homework
- PATCH `/api/homework/:id` - Update homework
- DELETE `/api/homework/:id` - Delete homework
- POST `/api/homework/:id/submit` - Submit homework
- GET `/api/homework/my-submissions` - My submissions
- GET `/api/homework/submissions` - All submissions (MENTOR, ADMIN)
- PATCH `/api/homework/submissions/:id/review` - Review submission

## 🎯 Total: 58 Endpoints

**Roles:**
- ADMIN - Full access
- MENTOR - Course & content management
- ASSISTANT - Limited access
- STUDENT - Course access & submissions

## 🛠️ Tech Stack

- NestJS 10
- Prisma ORM
- PostgreSQL 15
- JWT Authentication
- Swagger/OpenAPI
- Docker & Docker Compose

## 📦 Build
```bash
npm run build
npm run start:prod
```