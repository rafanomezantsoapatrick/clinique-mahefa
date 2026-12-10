<?php
use App\Auth;
use App\Data\Store;

return function($router) {
    $router->get('/api/patients', function() {
        Auth::requireAdmin();
        $data = Store::loadClinic();
        echo json_encode($data['patients'] ?? []);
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
            echo json_encode(['error' => 'L’âge doit être compris entre 0 et 120 ans.']);
            return;
        }
        $data = Store::loadClinic();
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
        $data['patients'][] = $patient;
        Store::saveClinic($data);
        http_response_code(201);
        echo json_encode($patient);
    });

    $router->patch('/api/patients/:id', function() {
        Auth::requireAdmin();
        // Le routeur ne gère pas les paramètres dynamiques — on extrait manuellement
        $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        $id = basename($uri);
        $body = json_decode(file_get_contents('php://input'), true);
        $data = Store::loadClinic();
        foreach ($data['patients'] as &$p) {
            if ($p['id'] === $id) {
                if (isset($body['name'])) $p['name'] = trim($body['name']);
                if (isset($body['age'])) $p['age'] = (int)$body['age'];
                if (isset($body['phone'])) $p['phone'] = trim($body['phone']);
                if (isset($body['email'])) $p['email'] = trim($body['email']);
                if (isset($body['concern'])) $p['concern'] = $body['concern'];
                Store::saveClinic($data);
                echo json_encode($p);
                return;
            }
        }
        http_response_code(404);
        echo json_encode(['error' => 'Patient inconnu.']);
    });

    $router->delete('/api/patients/:id', function() {
        Auth::requireAdmin();
        $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        $id = basename($uri);
        $data = Store::loadClinic();
        foreach ($data['appointments'] as $a) {
            if ($a['patientId'] === $id) {
                http_response_code(409);
                echo json_encode(['error' => 'Ce patient a des rendez-vous associés et ne peut pas être supprimé.']);
                return;
            }
        }
        $found = false;
        foreach ($data['patients'] as $i => $p) {
            if ($p['id'] === $id) { unset($data['patients'][$i]); $found = true; break; }
        }
        if (!$found) {
            http_response_code(404);
            echo json_encode(['error' => 'Patient inconnu.']);
            return;
        }
        $data['patients'] = array_values($data['patients']);
        Store::saveClinic($data);
        http_response_code(204);
    });
};
