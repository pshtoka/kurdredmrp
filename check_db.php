<?php
/**
 * KURD REDM RP - Full Diagnostic Tool
 * Open this in your browser to test everything:
 * Local:  http://localhost/KURD REDM RP/check_db.php
 * Live:   https://kurdredmrp.xo.je/check_db.php
 */

// Only allow access with a key for security on live sites
$key = $_GET['key'] ?? '';
$allowedKeys = ['kurd_debug_2025', ''];
// On live site, require a key. On local, allow without key.
$is_local = ($_SERVER['SERVER_NAME'] === 'localhost' || $_SERVER['SERVER_ADDR'] === '127.0.0.1');
if (!$is_local && !in_array($key, $allowedKeys)) {
    http_response_code(403);
    die('Access denied. Add ?key=kurd_debug_2025 to the URL.');
}

header('Content-Type: text/html; charset=utf-8');

function ok($msg) { echo "<li style='color:#2ecc71'>✅ " . htmlspecialchars($msg) . "</li>"; }
function err($msg) { echo "<li style='color:#e74c3c'>❌ " . htmlspecialchars($msg) . "</li>"; }
function warn($msg) { echo "<li style='color:#f39c12'>⚠️ " . htmlspecialchars($msg) . "</li>"; }
function info($msg) { echo "<li style='color:#3498db'>ℹ️ " . htmlspecialchars($msg) . "</li>"; }

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>KURD REDM RP - Diagnostics</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { background: #0a0a0f; color: #fff; font-family: 'Courier New', monospace; padding: 30px; }
        h1 { color: #f93838; font-size: 28px; margin-bottom: 5px; }
        h2 { color: #fff; font-size: 16px; margin: 25px 0 10px; padding-bottom: 8px; border-bottom: 1px solid #222; }
        ul { list-style: none; padding: 0; }
        li { padding: 8px 0; font-size: 14px; border-bottom: 1px solid #111; }
        .card { background: #111; border: 1px solid #222; border-radius: 10px; padding: 20px; margin-bottom: 20px; }
        .badge { display: inline-block; padding: 3px 10px; border-radius: 4px; font-size: 11px; font-weight: bold; }
        .badge-local { background: #3498db; color: #fff; }
        .badge-live { background: #f93838; color: #fff; }
        pre { background: #000; padding: 15px; border-radius: 8px; overflow-x: auto; font-size: 12px; color: #aaa; }
    </style>
</head>
<body>
<h1>⚙️ KURD REDM RP — DIAGNOSTICS</h1>
<p style="color:#666; margin-bottom:20px;">Environment: 
    <span class="badge <?= $is_local ? 'badge-local' : 'badge-live' ?>">
        <?= $is_local ? 'LOCAL (XAMPP)' : 'LIVE HOSTING' ?>
    </span>
    &nbsp;| Server: <code style="color:#f93838"><?= htmlspecialchars($_SERVER['SERVER_NAME'] ?? 'unknown') ?></code>
    &nbsp;| PHP: <code style="color:#f93838"><?= PHP_VERSION ?></code>
</p>

<!-- STEP 1: DB Config -->
<div class="card">
<h2>1️⃣ Database Config (db_config.php)</h2>
<ul>
<?php
try {
    require_once 'db_config.php';
    ok("db_config.php loaded successfully");
    info("Host: " . ($is_local ? 'localhost' : 'sql100.infinityfree.com'));
    info("Database: " . ($is_local ? 'kurd_redm_rp' : 'if0_41729620_kurd_redm_rp'));
} catch (Exception $e) {
    err("db_config.php FAILED: " . $e->getMessage());
}
?>
</ul>
</div>

<!-- STEP 2: Connection -->
<div class="card">
<h2>2️⃣ Database Connection</h2>
<ul>
<?php
if (!isset($pdo)) {
    err("No PDO connection — db_config.php failed above");
} else {
    ok("PDO connection established!");
    try {
        $v = $pdo->query("SELECT VERSION()")->fetchColumn();
        info("MySQL Version: " . $v);
    } catch (Exception $e) {
        err("Could not get version: " . $e->getMessage());
    }
}
?>
</ul>
</div>

<!-- STEP 3: Tables -->
<div class="card">
<h2>3️⃣ Database Tables</h2>
<ul>
<?php
if (isset($pdo)) {
    $requiredTables = ['categories', 'rules', 'shop', 'staff', 'settings', 'alerts', 'features', 'tournaments', 'admins'];
    foreach ($requiredTables as $table) {
        try {
            $count = $pdo->query("SELECT COUNT(*) FROM `$table`")->fetchColumn();
            ok("Table `$table` exists — {$count} rows");
        } catch (Exception $e) {
            err("Table `$table` MISSING or error: " . $e->getMessage());
        }
    }
} else {
    warn("Skipped — no DB connection");
}
?>
</ul>
</div>

<!-- STEP 4: Admins -->
<div class="card">
<h2>4️⃣ Admin Accounts</h2>
<ul>
<?php
if (isset($pdo)) {
    try {
        $stmt = $pdo->query("SELECT id, username, role, created_at FROM admins");
        $admins = $stmt->fetchAll(PDO::FETCH_ASSOC);
        if (count($admins) === 0) {
            err("NO admin accounts found! Run api.php?action=get_all to trigger auto-setup.");
        } else {
            foreach ($admins as $a) {
                ok("Admin: {$a['username']} | Role: {$a['role']} | Created: {$a['created_at']}");
            }
        }
    } catch (Exception $e) {
        err("Could not query admins: " . $e->getMessage());
    }
} else {
    warn("Skipped — no DB connection");
}
?>
</ul>
</div>

<!-- STEP 5: API Test -->
<div class="card">
<h2>5️⃣ API Test (api.php?action=get_all)</h2>
<ul>
<?php
$apiUrl = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https' : 'http') . '://' . $_SERVER['HTTP_HOST'] . dirname($_SERVER['REQUEST_URI']) . '/api.php?action=get_all';
info("Testing URL: " . $apiUrl);

$ctx = stream_context_create(['http' => ['timeout' => 10, 'ignore_errors' => true]]);
$result = @file_get_contents($apiUrl, false, $ctx);

if ($result === false) {
    err("Could not reach api.php — file_get_contents failed");
} else {
    $json = json_decode($result, true);
    if ($json === null) {
        err("api.php returned non-JSON response!");
        echo "<li><pre>" . htmlspecialchars(substr($result, 0, 500)) . "</pre></li>";
    } elseif ($json['success'] === true) {
        ok("api.php is working correctly!");
        $d = $json['data'];
        info("Rules: " . count($d['rules'] ?? []));
        info("Shop items: " . count($d['shop'] ?? []));
        info("Staff: " . count($d['staff'] ?? []));
        info("Tournaments: " . count($d['tournaments'] ?? []));
    } else {
        err("api.php returned error: " . ($json['error'] ?? 'unknown'));
    }
}
?>
</ul>
</div>

<!-- STEP 6: File Permissions -->
<div class="card">
<h2>6️⃣ Uploads Directory</h2>
<ul>
<?php
$uploadDir = __DIR__ . '/uploads/';
if (!is_dir($uploadDir)) {
    if (mkdir($uploadDir, 0755, true)) {
        ok("'uploads/' folder created successfully");
    } else {
        err("Could not create 'uploads/' folder — check permissions");
    }
} else {
    ok("'uploads/' folder exists");
    if (is_writable($uploadDir)) {
        ok("'uploads/' folder is WRITABLE");
    } else {
        err("'uploads/' folder is NOT writable — images cannot be uploaded");
    }
}
?>
</ul>
</div>

<!-- STEP 7: Login Test -->
<div class="card">
<h2>7️⃣ Quick Actions</h2>
<ul>
<li style="padding: 10px 0;">
    <a href="admindilon.html" style="color:#f93838; text-decoration:none; font-weight:bold;">
        → Go to Admin Panel (user: admin, pass: admin123)
    </a>
</li>
<li style="padding: 10px 0;">
    <a href="index.html" style="color:#3498db; text-decoration:none; font-weight:bold;">
        → Go to Main Website
    </a>
</li>
<li style="padding: 10px 0;">
    <a href="api.php?action=get_all" style="color:#2ecc71; text-decoration:none; font-weight:bold;">
        → View Raw API Data
    </a>
</li>
</ul>
</div>

<p style="color:#333; font-size:11px; margin-top:20px;">
    ⚠️ Delete or restrict access to this file on your live server after setup is complete.
</p>
</body>
</html>
