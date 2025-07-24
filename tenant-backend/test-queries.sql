-- Test Queries for Tenant Database
-- Run these in MySQL Workbench to check your data

USE tenant_db;

-- Check all tables
SHOW TABLES;

-- Check users
SELECT * FROM user;

-- Check bills
SELECT * FROM bill;

-- Check payments
SELECT * FROM payment;

-- Check roles
SELECT * FROM role;

-- Count records
SELECT 
    'Users' as table_name, COUNT(*) as count FROM user
UNION ALL
SELECT 
    'Bills' as table_name, COUNT(*) as count FROM bill
UNION ALL
SELECT 
    'Payments' as table_name, COUNT(*) as count FROM payment
UNION ALL
SELECT 
    'Roles' as table_name, COUNT(*) as count FROM role;

-- Check recent users
SELECT id, email, role, created_at FROM user ORDER BY created_at DESC LIMIT 10;

-- Check recent bills
SELECT id, utility_name, amount, tenant_email, created_by, created_at 
FROM bill ORDER BY created_at DESC LIMIT 10; 