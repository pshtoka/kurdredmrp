<?php
// proxy.php - Kurd RedM RP Server Proxy
// Place this file on your web hosting server.
// It fetches data from the RedM server and passes it to the browser with CORS headers.

header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');
header('Cache-Control: no-cache, must-revalidate');

$server_ip   = '45.151.44.137';
$server_port = '30120';
$endpoint    = isset($_GET['endpoint']) ? $_GET['endpoint'] : 'players.json';

// Only allow safe endpoints
$allowed = ['players.json', 'info.json', 'dynamic.json'];
if (!in_array($endpoint, $allowed)) {
    http_response_code(403);
    echo json_encode(['error' => 'Endpoint not allowed']);
    exit;
}

$url = "http://{$server_ip}:{$server_port}/{$endpoint}";

$ctx = stream_context_create([
    'http' => [
        'timeout'        => 5,
        'ignore_errors'  => true,
    ]
]);

$result = @file_get_contents($url, false, $ctx);

if ($result === false) {
    http_response_code(503);
    echo json_encode(['error' => 'Could not reach server', 'status' => 'offline']);
    exit;
}

echo $result;
