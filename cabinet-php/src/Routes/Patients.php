<?php
use App\Auth;
use App\Data\Database;

return function($router) {
    $router->get('/api/patients', function() {
        Auth::requireAdmin();
        $pdo = Database::getInstance();
        $stmt = $pdo->query("SELECT * FROM patients ORDER BY name");
        echo json_encode($stmt->fetchAll());
    });

    $router->post('/api/patients', function() {
        Auth::requireAdmin();
        $body = json_decode(file_get_contents('php://input'), true);
        $name = trim($body['name'] ?? '');

        if (strlen($name) < 2 || strlen($name) > 100) {
            http_response_code(400);
            echo json_encode(['error' => 'Le nom doit contenir entre 2 et 100 caractères.']);
            return;
        }

        $age = (int)($body['age'] ?? 0);
        if ($age < 0 || $age > 120) {
            http_response_code(400);
            echo json_encode(['error' => 'L\'âge doit être compris entre 0 et 120 ans.']);
            return;
        }

        $pdo = Database::getInstance();
        $parts = explode(' ', $name);
        $initials = strtoupper(substr($parts[0] ?? '', 0, 1) . substr($parts[1] ?? '', 0, 1));

        $patient = [
            'id' => bin2hex(random_bytes(16)),
            'name' => $name,
            'initials' => $initials,
            'age' => $age,
            'phone' => trim($body['phone'] ?? ''),
            'email' => trim($body['email'] ?? ''),
            'concern' => $body['concern'] ?? 'Consultation dentaire',
            'color' => '#c7d8d2',
        ];

        $stmt = $pdo->prepare("
            INSERT INTO patients (id, name, initials, age, phone, email, concern, color)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $patient['id'], $patient['name'], $patient['initials'], $patient['age'],
            $patient['phone'], $patient['email'], $patient['concern'], $patient['color']
        ]);

        http_response_code(201);
        echo json_encode($patient);
    });

    $router->patch('/api/patients/:id', function() {
        Auth::requireAdmin();
        $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        $id = basename($uri);
        $body = json_decode(file_get_contents('php://input'), true);

        $pdo = Database::getInstance();
        $stmt = $pdo->prepare("SELECT * FROM patients WHERE id = ?");
        $stmt->execute([$id]);
        $patient = $stmt->fetch();

        if (!$patient) {
            http_response_code(404);
            echo json_encode(['error' => 'Patient inconnu.']);
            return;
        }

        $fields = ['name', 'age', 'phone', 'email', 'concern'];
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
            $stmt = $pdo->prepare("UPDATE patients SET " . implode(', ', $updates) . " WHERE id = ?");
            $stmt->execute($params);
        }

        $stmt = $pdo->prepare("SELECT * FROM patients WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode($stmt->fetch());
    });

    $router->delete('/api/patients/:id', function() {
        Auth::requireAdmin();
        $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        $id = basename($uri);
        $pdo = Database::getInstance();

        $stmt = $pdo->prepare("SELECT COUNT(*) FROM appointments WHERE patient_id = ?");
        $stmt->execute([$id]);
        if ($stmt->fetchColumn() > 0) {
            http_response_code(409);
            echo json_encode(['error' => 'Ce patient a des rendez-vous associés.']);
            return;
        }

        $stmt = $pdo->prepare("DELETE FROM patients WHERE id = ?");
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(['error' => 'Patient inconnu.']);
            return;
        }

        http_response_code(204);
    });
};
