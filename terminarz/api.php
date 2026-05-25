<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

$host = 'localhost';
$db   = 'terminarz';
$user = 'root';        // zmień na swoje dane
$pass = '';            // zmień na swoje dane

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    die(json_encode(['error' => 'Błąd połączenia']));
}

$action = $_GET['action'] ?? '';

switch($action) {
    case 'get_month':
        $year = (int)$_GET['year'];
        $month = (int)$_GET['month'];
        
        $start = "$year-$month-01";
        $end = date('Y-m-t', strtotime($start));
        
        $stmt = $pdo->prepare("SELECT * FROM events WHERE event_date BETWEEN ? AND ? ORDER BY event_date");
        $stmt->execute([$start, $end . ' 23:59:59']);
        echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
        break;

    case 'get_day':
        $date = $_GET['date']; // YYYY-MM-DD
        $stmt = $pdo->prepare("SELECT * FROM events WHERE DATE(event_date) = ? ORDER BY event_date");
        $stmt->execute([$date]);
        echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
        break;

    case 'create':
        $data = json_decode(file_get_contents('php://input'), true);
        
        $stmt = $pdo->prepare("INSERT INTO events (type, title, event_date, description) VALUES (?, ?, ?, ?)");
        $success = $stmt->execute([
            $data['type'],
            $data['title'],
            $data['event_date'],
            $data['description'] ?? null
        ]);
        
        echo json_encode(['success' => $success, 'id' => $pdo->lastInsertId()]);
        break;

    case 'delete':
        $id = (int)$_GET['id'];
        $stmt = $pdo->prepare("DELETE FROM events WHERE id = ?");
        echo json_encode(['success' => $stmt->execute([$id])]);
        break;
}