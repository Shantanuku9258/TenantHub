-- =====================================================
-- H2 DATABASE CLEANUP SCRIPT FOR TENANT BACKEND
-- =====================================================
-- This script will DELETE ALL DATA from the H2 database
-- WARNING: This will permanently delete all users, bills, payments, etc.
-- =====================================================

-- Show current data counts before deletion
SELECT 'BEFORE DELETION - Current Data Counts:' as info;
SELECT 'Users' as table_name, COUNT(*) as count FROM USER
UNION ALL
SELECT 'Bills' as table_name, COUNT(*) as count FROM BILL
UNION ALL
SELECT 'Payments' as table_name, COUNT(*) as count FROM PAYMENT
UNION ALL
SELECT 'Roles' as table_name, COUNT(*) as count FROM ROLE;

-- Delete all data from tables (in correct order to avoid foreign key issues)
DELETE FROM PAYMENT;
DELETE FROM BILL;
DELETE FROM USER;
DELETE FROM ROLE;

-- Reset auto-increment counters (H2 syntax)
ALTER TABLE PAYMENT ALTER COLUMN ID RESTART WITH 1;
ALTER TABLE BILL ALTER COLUMN ID RESTART WITH 1;
ALTER TABLE USER ALTER COLUMN ID RESTART WITH 1;
ALTER TABLE ROLE ALTER COLUMN ID RESTART WITH 1;

-- Show data counts after deletion
SELECT 'AFTER DELETION - Data Counts:' as info;
SELECT 'Users' as table_name, COUNT(*) as count FROM USER
UNION ALL
SELECT 'Bills' as table_name, COUNT(*) as count FROM BILL
UNION ALL
SELECT 'Payments' as table_name, COUNT(*) as count FROM PAYMENT
UNION ALL
SELECT 'Roles' as table_name, COUNT(*) as count FROM ROLE;

-- Show all tables are empty
SELECT 'All tables should now be empty:' as info;
SELECT 'USER' as table_name, COUNT(*) as count FROM USER
UNION ALL
SELECT 'BILL' as table_name, COUNT(*) as count FROM BILL
UNION ALL
SELECT 'PAYMENT' as table_name, COUNT(*) as count FROM PAYMENT
UNION ALL
SELECT 'ROLE' as table_name, COUNT(*) as count FROM ROLE;

SELECT 'H2 Database cleanup completed successfully!' as status; 