# Tenant Management System Backend

A comprehensive Spring Boot application for managing tenant properties, bills, payments, and maintenance requests.

## 🚀 Quick Start

### Prerequisites
- Java 20 or higher
- Maven 3.6+
- MySQL 8.0+ (or MySQL 5.7+)
- Node.js 16+ (for frontend)

### MySQL Database Setup

1. **Install MySQL** (if not already installed)
   - Download from: https://dev.mysql.com/downloads/mysql/
   - Or use package manager: `sudo apt install mysql-server` (Ubuntu)

2. **Start MySQL Service**
   ```bash
   # Windows
   net start mysql
   
   # Linux/Mac
   sudo systemctl start mysql
   ```

3. **Access MySQL as Root**
   ```bash
   mysql -u root -p
   # Enter password: 0000
   ```

4. **Run Setup Script**
   ```bash
   mysql -u root -p < setup-mysql.sql
   # Or copy-paste the contents of setup-mysql.sql in MySQL console
   ```

5. **Verify Database**
   ```sql
   SHOW DATABASES;
   USE tenantdb;
   SHOW TABLES;
   ```

### Environment Variables

Create a `.env` file in the root directory with the following variables:

```bash
# Database Configuration
DB_USERNAME=root
DB_PASSWORD=0000

# JWT Configuration
JWT_SECRET=your_very_long_and_secure_jwt_secret_key_here
JWT_ACCESS_TOKEN_EXPIRY=7200000
JWT_REFRESH_TOKEN_EXPIRY=604800000

# CORS Configuration
CORS_ALLOWED_ORIGINS=http://localhost:3000

# Logging Configuration
SECURITY_LOG_LEVEL=WARN
APP_LOG_LEVEL=INFO

# Error Handling
INCLUDE_ERROR_MESSAGE=NEVER
INCLUDE_BINDING_ERRORS=NEVER
INCLUDE_STACKTRACE=NEVER
```

### Running the Application

1. **Backend (Spring Boot)**
   ```bash
   cd tenant-backend
   mvn spring-boot:run
   ```
   The application will start on `http://localhost:8080`

2. **Frontend (React)**
   ```bash
   cd tenant-frontend
   npm install
   npm start
   ```
   The frontend will start on `http://localhost:3000`

## 🔧 API Endpoints

### Authentication
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/refresh` - Refresh JWT token
- `POST /api/v1/auth/logout` - User logout

### Bills
- `GET /api/bills/my-bills` - Get user's bills
- `POST /api/bills` - Create bill (Admin only)
- `POST /api/bills/shared` - Create shared bill
- `PUT /api/bills/{id}` - Update bill
- `DELETE /api/bills/{id}` - Delete bill

### Payments
- `POST /api/payment/create-order` - Create Razorpay order
- `POST /api/payment/verify` - Verify payment
- `GET /api/payment/history` - Payment history

### Properties
- `GET /api/properties` - Get all properties (Admin only)
- `POST /api/properties` - Create property (Admin only)
- `PUT /api/properties/{id}` - Update property (Admin only)

## 🔒 Security Features

- JWT-based authentication
- Role-based access control (ADMIN, TENANT, OWNER)
- Password encryption with BCrypt
- CORS configuration
- Input validation and sanitization

## 📊 Database

The application uses MySQL database for production-ready data persistence.

### Database Schema
- Users (authentication and user management)
- Properties (property information)
- Units (individual units within properties)
- Bills (utility and rent bills)
- Payments (payment records)
- TenantAssignments (tenant-unit relationships)
- MaintenanceRequests (maintenance tracking)
- Notifications (system notifications)

### MySQL Configuration
- **Host**: localhost
- **Port**: 3306
- **Database**: tenantdb
- **Username**: root
- **Password**: 0000
- **Driver**: com.mysql.cj.jdbc.Driver

## 🧪 Testing

Run tests with:
```bash
mvn test
```

## 📝 Logging

Logs are configured to minimize sensitive information exposure:
- Security logs: WARN level
- Application logs: INFO level
- Error details: Disabled in production

## 🔧 Configuration

All configuration is externalized through environment variables for security and flexibility.

### Database Migration from H2 to MySQL

If you were previously using H2 database:

1. **Backup H2 Data** (if needed)
   - Copy `data/tenantdb.mv.db` file
   - Export data using H2 console

2. **Switch to MySQL**
   - Update application.properties (already done)
   - Run MySQL setup script
   - Start application - tables will be created automatically

3. **Verify Migration**
   - Check MySQL tables: `SHOW TABLES;`
   - Test application functionality
   - Verify sample data is loaded

## 📄 License

This project is licensed under the MIT License. 