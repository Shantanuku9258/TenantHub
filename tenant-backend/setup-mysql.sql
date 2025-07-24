-- MySQL Database Setup Script for Tenant Management System
-- Run this script as root user in MySQL

-- Create database if it doesn't exist
CREATE DATABASE IF NOT EXISTS tenantdb;

-- Use the database
USE tenantdb;

-- Create user for the application (optional - you can use root)
-- CREATE USER IF NOT EXISTS 'tenantuser'@'localhost' IDENTIFIED BY 'tenantpass';
-- GRANT ALL PRIVILEGES ON tenantdb.* TO 'tenantuser'@'localhost';
-- FLUSH PRIVILEGES;

-- Show current user and database
SELECT USER() as current_user, DATABASE() as current_database;

-- Verify database creation
SHOW DATABASES LIKE 'tenantdb';

-- Show tables (will be empty initially, created by Hibernate)
SHOW TABLES;

-- After running the application, you should see these tables:
-- user, bill, payment, role 