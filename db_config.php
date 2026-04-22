<?php
/**
 * KURD REDM RP - Database Configuration
 * Optimized for local development and live hosting (Ezyro/InfinityFree)
 */

// ENVIRONMENT SETTINGS
$is_local = ($_SERVER['SERVER_NAME'] === 'localhost' || $_SERVER['SERVER_ADDR'] === '127.0.0.1');

if ($is_local) {
    // Local Settings (XAMPP)
    $host = 'localhost';
    $db   = 'kurd_redm_rp';
    $user = 'root';
    $pass = '';
} else {
    // Live Hosting Settings (InfinityFree)
    $host = 'sql100.infinityfree.com';
    $db   = 'if0_41729620_kurd_redm_rp';
    $user = 'if0_41729620';
    $pass = '4NualyPurbdzp';
}

$charset = 'utf8mb4';

$dsn = "mysql:host=$host;dbname=$db;charset=$charset";
$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
    $pdo = new PDO($dsn, $user, $pass, $options);
} catch (\PDOException $e) {
    // In production, don't show full error details to users
    header('Content-Type: application/json');
    $error_msg = $is_local ? $e->getMessage() : 'Database connection error. Please try again later.';
    echo json_encode(['success' => false, 'error' => $error_msg]);
    exit;
}
?>