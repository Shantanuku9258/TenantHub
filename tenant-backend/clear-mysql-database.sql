-- =====================================================
-- COMPLETE DATABASE CLEANUP SCRIPT FOR TENANT BACKEND
-- =====================================================
-- This script will DELETE ALL DATA from the tenant_db database
-- WARNING: This will permanently delete all users, bills, payments, etc.
-- =====================================================

USE tenant_db;

-- Disable foreign key checks temporarily
SET FOREIGN_KEY_CHECKS = 0;

-- Show current data counts before deletion
SELECT 'BEFORE DELETION - Current Data Counts:' as info;
SELECT 'Users' as table_name, COUNT(*) as count FROM user
UNION ALL
SELECT 'Bills' as table_name, COUNT(*) as count FROM bill
UNION ALL
SELECT 'Payments' as table_name, COUNT(*) as count FROM payment
UNION ALL
SELECT 'Roles' as table_name, COUNT(*) as count FROM role;

-- Delete all data from tables (in correct order to avoid foreign key issues)
DELETE FROM payment;
DELETE FROM bill;
DELETE FROM user;
DELETE FROM role;

-- Reset auto-increment counters
ALTER TABLE payment AUTO_INCREMENT = 1;
ALTER TABLE bill AUTO_INCREMENT = 1;
ALTER TABLE user AUTO_INCREMENT = 1;
ALTER TABLE role AUTO_INCREMENT = 1;

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;

-- Show data counts after deletion
SELECT 'AFTER DELETION - Data Counts:' as info;
SELECT 'Users' as table_name, COUNT(*) as count FROM user
UNION ALL
SELECT 'Bills' as table_name, COUNT(*) as count FROM bill
UNION ALL
SELECT 'Payments' as table_name, COUNT(*) as count FROM payment
UNION ALL
SELECT 'Roles' as table_name, COUNT(*) as count FROM role;

-- Show all tables are empty
SELECT 'All tables should now be empty:' as info;
SELECT 'user' as table_name, COUNT(*) as count FROM user
UNION ALL
SELECT 'bill' as table_name, COUNT(*) as count FROM bill
UNION ALL
SELECT 'payment' as table_name, COUNT(*) as count FROM payment
UNION ALL
SELECT 'role' as table_name, COUNT(*) as count FROM role;

SELECT 'Database cleanup completed successfully!' as status;

-- MySQL Database Cleanup Script
-- WARNING: This will delete all data in the tenantdb database
-- Run this script as root user in MySQL

USE tenantdb;

-- Drop all tables (in correct order due to foreign key constraints)
DROP TABLE IF EXISTS bill_paid_tenants;
DROP TABLE IF EXISTS bill_shared_tenants;
DROP TABLE IF EXISTS bills;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS maintenance_requests;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS tenant_assignments;
DROP TABLE IF EXISTS units;
DROP TABLE IF EXISTS properties;
DROP TABLE IF EXISTS users;

-- Verify tables are dropped
SHOW TABLES;

-- Optional: Drop and recreate database
-- DROP DATABASE IF EXISTS tenantdb;
-- CREATE DATABASE tenantdb;
-- USE tenantdb; 