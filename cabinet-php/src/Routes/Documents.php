<?php
use App\Auth;
use App\Data\Store;

return function($router) {
    $router->get('/api/documents', function() {
        Auth::requireAdmin();
        $data = Store::loadClinic();
        $docs = $data['documents'] ?? [];
        $result = array_map(function($doc) {
            return array_merge($doc, [
                'editable' => ($doc['builtIn'] ?? false) !== true,
                'indexed' => ($doc['ragEnabled'] ?? true) !== false,
            ]);
        }, $docs);
        echo json_encode(array_values($result));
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
        $doc = [
            'id' => bin2hex(random_bytes(16)),
            'title' => $title,
            'text' => $text,
            'createdAt' => date('c'),
            'builtIn' => false,
            'ragEnabled' => true,
        ];
        $data = Store::loadClinic();
        $data['documents'][] = $doc;
        Store::saveClinic($data);
        http_response_code(201);
        echo json_encode(array_merge($doc, ['editable' => true, 'indexed' => true]));
    });

    $router->patch('/api/documents/:id', function() {
        Auth::requireAdmin();
        $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        $id = basename($uri);
        $body = json_decode(file_get_contents('php://input'), true);
        $data = Store::loadClinic();
        foreach ($data['documents'] as &$doc) {
            if ($doc['id'] === $id && ($doc['builtIn'] ?? false) !== true) {
                if (isset($body['title'])) $doc['title'] = trim($body['title']);
                if (isset($body['text'])) $doc['text'] = trim($body['text']);
                if (isset($body['ragEnabled'])) $doc['ragEnabled'] = (bool)$body['ragEnabled'];
                Store::saveClinic($data);
                echo json_encode(array_merge($doc, ['editable' => true, 'indexed' => $doc['ragEnabled'] !== false]));
                return;
            }
        }
        http_response_code(404);
        echo json_encode(['error' => 'Document non trouvé ou non éditable.']);
    });

    $router->delete('/api/documents/:id', function() {
        Auth::requireAdmin();
        $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        $id = basename($uri);
        $data = Store::loadClinic();
        foreach ($data['documents'] as $i => $doc) {
            if ($doc['id'] === $id && ($doc['builtIn'] ?? false) !== true) {
                unset($data['documents'][$i]);
                $data['documents'] = array_values($data['documents']);
                Store::saveClinic($data);
                http_response_code(204);
                return;
            }
        }
        http_response_code(404);
        echo json_encode(['error' => 'Document non trouvé ou document intégré.']);
    });
};
