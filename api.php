<?php
// ============================================
// KURD REDM RP - Shared Data API (MySQL Version)
// ============================================
// This API connects to a MySQL database instead
// of a JSON file for better performance and 
// reliability.
// ============================================

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');

// Include database configuration
require_once 'db_config.php';

// ENVIRONMENT SETTINGS
if (!$is_local) {
    error_reporting(0);
    ini_set('display_errors', 0);
} else {
    error_reporting(E_ALL);
    ini_set('display_errors', 1);
}

// =====================
// CONFIG
// =====================
define('ADMIN_SECRET', 'kurd_admin_2025_secret_key');

// =====================
// HELPERS
// =====================
function verifyAdmin($body) {
    global $pdo;
    
    $username = $body['admin_username'] ?? $_POST['admin_username'] ?? null;
    $password = $body['admin_password'] ?? $_POST['admin_password'] ?? null;
    $secret = $body['secret'] ?? $_POST['secret'] ?? null;

    if ($secret && $secret === ADMIN_SECRET) {
        return ['username' => 'system', 'role' => 'superadmin'];
    }

    if ($username && $password) {
        $stmt = $pdo->prepare("SELECT * FROM admins WHERE username = ?");
        $stmt->execute([$username]);
        $admin = $stmt->fetch();
        
        if ($admin && password_verify($password, $admin['password'])) {
            return $admin;
        }
    }
    
    return false;
}

function getSettings($key, $default = []) {
    global $pdo;
    $stmt = $pdo->prepare("SELECT setting_value FROM settings WHERE setting_key = ?");
    $stmt->execute([$key]);
    $row = $stmt->fetch();
    return $row ? json_decode($row['setting_value'], true) : $default;
}

function updateSettings($key, $value) {
    global $pdo;
    $json = json_encode($value, JSON_UNESCAPED_UNICODE);
    $stmt = $pdo->prepare("INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?");
    return $stmt->execute([$key, $json, $json]);
}

// Helper to ensure database is up to date
function migrateDatabase($pdo) {
    try {
        // Create ALL tables first (safe for fresh databases)
        $pdo->exec("CREATE TABLE IF NOT EXISTS categories (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            icon VARCHAR(100) DEFAULT 'gavel'
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $pdo->exec("CREATE TABLE IF NOT EXISTS rules (
            id INT AUTO_INCREMENT PRIMARY KEY,
            category VARCHAR(100) NOT NULL,
            title VARCHAR(255) NOT NULL,
            content TEXT NOT NULL,
            severity VARCHAR(50) DEFAULT 'Medium',
            punishment VARCHAR(255) DEFAULT 'Warning',
            custom_icon VARCHAR(100) DEFAULT '',
            image_url VARCHAR(255) DEFAULT ''
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $pdo->exec("CREATE TABLE IF NOT EXISTS shop (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            price DECIMAL(10,2) NOT NULL DEFAULT 0,
            category VARCHAR(100) NOT NULL DEFAULT 'OTHER',
            image_url VARCHAR(255) DEFAULT '',
            description TEXT,
            discount INT DEFAULT 0
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $pdo->exec("CREATE TABLE IF NOT EXISTS staff (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            role VARCHAR(100) NOT NULL,
            description TEXT DEFAULT '',
            status VARCHAR(20) DEFAULT 'offline',
            avatar_url VARCHAR(255) DEFAULT ''
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $pdo->exec("CREATE TABLE IF NOT EXISTS settings (
            setting_key VARCHAR(100) NOT NULL,
            setting_value TEXT NOT NULL,
            PRIMARY KEY (setting_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $pdo->exec("CREATE TABLE IF NOT EXISTS alerts (
            id INT AUTO_INCREMENT PRIMARY KEY,
            text TEXT NOT NULL,
            status VARCHAR(20) DEFAULT 'active'
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $pdo->exec("CREATE TABLE IF NOT EXISTS features (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            icon VARCHAR(100) DEFAULT 'star'
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $pdo->exec("CREATE TABLE IF NOT EXISTS tournaments (
            id INT AUTO_INCREMENT PRIMARY KEY,
            clan_name VARCHAR(255) NOT NULL,
            owner_name VARCHAR(255) NOT NULL,
            members TEXT NOT NULL,
            reserve VARCHAR(255) DEFAULT '',
            status VARCHAR(50) DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        $pdo->exec("CREATE TABLE IF NOT EXISTS admins (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            role ENUM('superadmin', 'admin') DEFAULT 'admin',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

        // Add discount column if missing (for existing installs)
        try {
            $stmt = $pdo->query("SHOW COLUMNS FROM shop LIKE 'discount'");
            if ($stmt->rowCount() == 0) {
                $pdo->exec("ALTER TABLE shop ADD COLUMN discount INT DEFAULT 0");
            }
        } catch (Exception $e) {}

        // Seed default categories if empty
        $stmt = $pdo->query("SELECT COUNT(*) FROM categories");
        if ($stmt->fetchColumn() == 0) {
            $pdo->exec("INSERT INTO categories (name, icon) VALUES
                ('GENERAL', 'gavel'),
                ('POLICE', 'user-nurse'),
                ('MEDIC', 'suitcase-medical'),
                ('GANG', 'skull')");
        }

        // Seed default settings if missing
        $stmt = $pdo->prepare("INSERT IGNORE INTO settings (setting_key, setting_value) VALUES (?, ?)");
        $stmt->execute(['hero_content', json_encode([
            'topTitle' => 'WELCOME TO',
            'highlightTitle' => 'KURD REDM',
            'subtitle' => 'Experience the most immersive Kurdish Red Dead Redemption 2 roleplay server.',
            'btnText' => 'JOIN SERVER NOW',
            'btnLink' => 'redm://connect/q9zjkp'
        ])]);
        $stmt->execute(['server_stats', json_encode(['jobs' => '20+', 'scripts' => '50+', 'members' => '200+'])]);
        $stmt->execute(['bracket_data', '[]']);

        // Seed default superadmin if empty
        $stmt = $pdo->query("SELECT COUNT(*) FROM admins");
        if ($stmt->fetchColumn() == 0) {
            $defaultPass = password_hash('admin123', PASSWORD_DEFAULT);
            $stmt = $pdo->prepare("INSERT INTO admins (username, password, role) VALUES (?, ?, 'superadmin')");
            $stmt->execute(['admin', $defaultPass]);
        }

    } catch (Exception $e) {
        // Log but don't crash - let the API continue
        error_log('KURD REDM Migration Error: ' . $e->getMessage());
    }
}
migrateDatabase($pdo);

// --- HELPER: HANDLE IMAGE UPLOAD ---
function handleUpload() {
    if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
        return null;
    }
    
    $uploadDir = 'uploads/';
    if (!is_dir($uploadDir)) mkdir($uploadDir, 0777, true);
    
    $fileInfo = pathinfo($_FILES['image']['name']);
    $extension = strtolower($fileInfo['extension']);
    $allowed = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
    
    if (!in_array($extension, $allowed)) return null;
    
    $fileName = uniqid() . '.' . $extension;
    $targetPath = $uploadDir . $fileName;
    
    if (move_uploaded_file($_FILES['image']['tmp_name'], $targetPath)) {
        return $targetPath;
    }
    return null;
}

// =====================
// ROUTING
// =====================
$action = isset($_GET['action']) ? $_GET['action'] : 'get_all';
$method = $_SERVER['REQUEST_METHOD'];

// --- GET ALL DATA ---
if ($method === 'GET' && $action === 'get_all') {
    try {
        $data = [];
        
        // Fetch Categories
        $stmt = $pdo->query("SELECT * FROM categories");
        $cats = $stmt->fetchAll();
        $data['categories'] = array_column($cats, 'name');
        $data['category_icons'] = array_combine($data['categories'], array_column($cats, 'icon'));
        
        // Fetch Rules
        $data['rules'] = $pdo->query("SELECT * FROM rules")->fetchAll();
        
        // Fetch Features
        $data['features'] = $pdo->query("SELECT * FROM features")->fetchAll();
        
        // Fetch Staff
        $data['staff'] = $pdo->query("SELECT * FROM staff")->fetchAll();
        
        // Fetch Shop
        $data['shop'] = $pdo->query("SELECT * FROM shop")->fetchAll();
        
        // Fetch Alerts
        $data['alerts'] = $pdo->query("SELECT * FROM alerts")->fetchAll();
        
        // Fetch Tournaments
        $data['tournaments'] = $pdo->query("SELECT * FROM tournaments ORDER BY created_at DESC")->fetchAll();
        foreach($data['tournaments'] as &$t) {
            $t['members'] = json_decode($t['members'], true) ?: [];
        }
        
        // Fetch Settings (Hero, Stats, Bracket)
        $data['hero'] = getSettings('hero_content');
        $data['server_stats'] = getSettings('server_stats');
        $data['bracket'] = getSettings('bracket_data');

        echo json_encode(['success' => true, 'data' => $data]);
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
    exit;
}

// --- POST ACTIONS ---
if ($method === 'POST') {
    $body = json_decode(file_get_contents('php://input'), true);
    
    // 2. Public Action: Tournament Register
    if ($action === 'tournament_register') {
        if (!$body || !isset($body['clan_name'])) {
            echo json_encode(['success' => false, 'error' => 'Invalid data']);
            exit;
        }
        $stmt = $pdo->prepare("INSERT INTO tournaments (clan_name, owner_name, members, reserve, status) VALUES (?, ?, ?, ?, 'pending')");
        $stmt->execute([
            $body['clan_name'],
            $body['owner_name'],
            json_encode($body['members'] ?? []),
            $body['reserve'] ?? ''
        ]);
        echo json_encode(['success' => true]);
        exit;
    }

    // 3. Secure Actions (Need Admin Credentials)
    $currentAdmin = verifyAdmin($body);
    if (!$currentAdmin) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Unauthorized']);
        exit;
    }

    try {
        switch ($action) {
            case 'login':
                // Already verified by verifyAdmin above
                echo json_encode(['success' => true, 'admin' => [
                    'username' => $currentAdmin['username'],
                    'role' => $currentAdmin['role']
                ]]);
                break;

            case 'get_admins':
                if ($currentAdmin['role'] !== 'superadmin') {
                    throw new Exception("Permission denied");
                }
                $stmt = $pdo->query("SELECT id, username, role, created_at FROM admins");
                echo json_encode(['success' => true, 'admins' => $stmt->fetchAll()]);
                break;

            case 'upsert_admin':
                if ($currentAdmin['role'] !== 'superadmin') {
                    throw new Exception("Permission denied");
                }
                $id = $body['id'] ?? null;
                $username = $body['username'];
                $password = $body['password'] ? password_hash($body['password'], PASSWORD_DEFAULT) : null;
                $role = $body['role'] ?? 'admin';

                if ($id) {
                    if ($password) {
                        $stmt = $pdo->prepare("UPDATE admins SET username = ?, password = ?, role = ? WHERE id = ?");
                        $stmt->execute([$username, $password, $role, $id]);
                    } else {
                        $stmt = $pdo->prepare("UPDATE admins SET username = ?, role = ? WHERE id = ?");
                        $stmt->execute([$username, $role, $id]);
                    }
                } else {
                    if (!$password) throw new Exception("Password required for new admins");
                    $stmt = $pdo->prepare("INSERT INTO admins (username, password, role) VALUES (?, ?, ?)");
                    $stmt->execute([$username, $password, $role]);
                }
                echo json_encode(['success' => true]);
                break;

            case 'delete_admin':
                if ($currentAdmin['role'] !== 'superadmin') {
                    throw new Exception("Permission denied");
                }
                $id = $body['id'];
                if ($id == $currentAdmin['id']) throw new Exception("Cannot delete yourself");
                
                $stmt = $pdo->prepare("DELETE FROM admins WHERE id = ?");
                $stmt->execute([$id]);
                echo json_encode(['success' => true]);
                break;

            case 'change_password':
                $newPassword = password_hash($body['new_password'], PASSWORD_DEFAULT);
                $stmt = $pdo->prepare("UPDATE admins SET password = ? WHERE id = ?");
                $stmt->execute([$newPassword, $currentAdmin['id']]);
                echo json_encode(['success' => true]);
                break;

            case 'upload_image':
                $path = handleUpload();
                if ($path) {
                    echo json_encode(['success' => true, 'path' => $path]);
                } else {
                    echo json_encode(['success' => false, 'error' => 'Upload failed']);
                }
                break;
            case 'save_all':
                if (isset($body['rules'])) {
                    $pdo->query("DELETE FROM rules");
                    foreach($body['rules'] as $r) {
                        $stmt = $pdo->prepare("INSERT INTO rules (category, title, content, severity, punishment, custom_icon, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)");
                        $stmt->execute([$r['category'], $r['title'], $r['content'] ?? $r['description'] ?? $r['desc'], $r['severity'], $r['punishment'], $r['customIcon'] ?? $r['custom_icon'] ?? '', $r['imageUrl'] ?? $r['image_url'] ?? '']);
                    }
                }
                if (isset($body['shop'])) {
                    $pdo->query("DELETE FROM shop");
                    foreach($body['shop'] as $item) {
                        $stmt = $pdo->prepare("INSERT INTO shop (title, price, category, image_url, description, discount) VALUES (?, ?, ?, ?, ?, ?)");
                        $stmt->execute([
                            $item['title'], 
                            $item['price'], 
                            $item['category'], 
                            $item['image_url'] ?? $item['image'], 
                            $item['description'] ?? $item['desc'],
                            $item['discount'] ?? 0
                        ]);
                    }
                }
                if (isset($body['staff'])) {
                    $pdo->query("DELETE FROM staff");
                    foreach($body['staff'] as $s) {
                        $stmt = $pdo->prepare("INSERT INTO staff (name, role, description, status, avatar_url) VALUES (?, ?, ?, ?, ?)");
                        $stmt->execute([$s['name'], $s['role'], $s['description'] ?? $s['desc'] ?? '', $s['status'] ?? 'offline', $s['avatar_url'] ?? $s['avatar'] ?? '']);
                    }
                }
                if (isset($body['hero'])) updateSettings('hero_content', $body['hero']);
                if (isset($body['server_stats'])) updateSettings('server_stats', $body['server_stats']);
                echo json_encode(['success' => true]);
                break;

            case 'tournament_action':
                $newStatus = $body['status'];
                $id = $body['id'];
                if ($newStatus === 'deleted') {
                    $stmt = $pdo->prepare("DELETE FROM tournaments WHERE id = ?");
                    $stmt->execute([$id]);
                } else {
                    $stmt = $pdo->prepare("UPDATE tournaments SET status = ? WHERE id = ?");
                    $stmt->execute([$newStatus, $id]);
                }
                echo json_encode(['success' => true]);
                break;

            case 'update_bracket':
                updateSettings('bracket_data', $body['bracket']);
                echo json_encode(['success' => true]);
                break;

            default:
                echo json_encode(['success' => false, 'error' => 'Unknown action']);
        }
    } catch (Exception $e) {
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'error' => 'Method not allowed']);
?>
