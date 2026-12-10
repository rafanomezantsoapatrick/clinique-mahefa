<?php
use App\Auth;
use App\Data\Database;

return function($router) {
    $router->get('/api/documents', function() {
        Auth::requireAdmin();
        $pdo = Database::getInstance();
        $stmt = $pdo->query("SELECT * FROM documents ORDER BY title");
        $docs = $stmt->fetchAll();

        // Reformater pour l'API
        $result = array_map(function($d) {
            return [
                'id' => $d['id'],
                'title' => $d['title'],
                'text' => $d['text'],
                'builtIn' => (bool)$d['built_in'],
                'ragEnabled' => (bool)$d['rag_enabled'],
                'editable' => !$d['built_in'],
                'indexed' => (bool)$d['rag_enabled'],
            ];
        }, $docs);

        echo json_encode($result);
    });

    $router->post('/api/documents', function() {
        Auth::requireAdmin();
        $body = json_decode(file_get_contents('php://input'), true);
        $title = trim($body['title'] ?? '');
        $text = trim($body['text'] ?? '');

        if (strlen($title) < 2 || strlen($title) > 120) {
            http_response_code(400);
            echo json_encode(['error' => 'Le titre doit contenir entre 2 et 120 caractères.']);
            return;
        }
        if (strlen($text) < 10 || strlen($text) > 20000) {
            http_response_code(400);
            echo json_encode(['error' => 'Le contenu doit contenir entre 10 et 20 000 caractères.']);
            return;
        }

        $pdo = Database::getInstance();
        $doc = [
            'id' => bin2hex(random_bytes(16)),
            'title' => $title,
            'text' => $text,
            'built_in' => 0,
            'rag_enabled' => 1,
        ];

        $stmt = $pdo->prepare("
            INSERT INTO documents (id, title, text, built_in, rag_enabled)
            VALUES (?, ?, ?, ?, ?)
        ");
        $stmt->execute([$doc['id'], $doc['title'], $doc['text'], $doc['built_in'], $doc['rag_enabled']]);

        http_response_code(201);
        echo json_encode([
            'id' => $doc['id'],
            'title' => $doc['title'],
            'text' => $doc['text'],
            'builtIn' => false,
            'ragEnabled' => true,
            'editable' => true,
            'indexed' => true,
        ]);
    });

    $router->patch('/api/documents/:id', function() {
        Auth::requireAdmin();
        $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        $id = basename($uri);
        $body = json_decode(file_get_contents('php://input'), true);
        $pdo = Database::getInstance();

        $stmt = $pdo->prepare("SELECT * FROM documents WHERE id = ? AND built_in = 0");
        $stmt->execute([$id]);
        $doc = $stmt->fetch();

        if (!$doc) {
            http_response_code(404);
            echo json_encode(['error' => 'Document non trouvé ou non éditable.']);
            return;
        }

        $fields = ['title', 'text', 'rag_enabled'];
        $updates = [];
        $params = [];
        foreach ($fields as $field) {
            if (isset($body[$field])) {
                $updates[] = "$field = ?";
                $params[] = $body[$field];
            }
        }

        if (!empty($updates)) {
            $params[] = $id;
            $stmt = $pdo->prepare("UPDATE documents SET " . implode(', ', $updates) . " WHERE id = ?");
            $stmt->execute($params);
        }

        echo json_encode(['ok' => true]);
    });

    $router->delete('/api/documents/:id', function() {
        Auth::requireAdmin();
        $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        $id = basename($uri);
        $pdo = Database::getInstance();

        $stmt = $pdo->prepare("DELETE FROM documents WHERE id = ? AND built_in = 0");
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(['error' => 'Document non trouvé ou document intégré.']);
            return;
        }

        http_response_code(204);
    });
};
