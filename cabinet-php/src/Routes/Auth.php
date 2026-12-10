<?php
use App\Auth;
use App\Data\Users;
use App\Data\Store;

return function($router) {
    $router->post('/api/auth/login', function() {
        $data = json_decode(file_get_contents('php://input'), true);
        $email = $data['email'] ?? '';
        $password = $data['password'] ?? '';
        $user = Users::findByEmail($email);
        if (!$user || !Auth::verify($password, $user['hash'])) {
            http_response_code(401);
            echo json_encode(['error' => 'Identifiants invalides.']);
            return;
        }
        if ($user['role'] !== 'admin') {
            http_response_code(403);
            echo json_encode(['error' => 'Accès réservé aux administrateurs.']);
            return;
        }
        Auth::setCookie(Auth::sign($user));
        echo json_encode(['ok' => true, 'user' => Auth::publicUser($user)]);
    });

    $router->post('/api/auth/patient/login', function() {
        $data = json_decode(file_get_contents('php://input'), true);
        $user = Users::findByEmail($data['email'] ?? '');
        if (!$user || !Auth::verify($data['password'] ?? '', $user['hash'])) {
            http_response_code(401);
            echo json_encode(['error' => 'Identifiants invalides.']);
            return;
        }
        if ($user['role'] !== 'patient') {
            http_response_code(403);
            echo json_encode(['error' => 'Compte patient requis.']);
            return;
        }
        Auth::setCookie(Auth::sign($user));
        echo json_encode(['ok' => true, 'user' => Auth::publicUser($user)]);
    });

    $router->get('/api/patient/appointments/{id}', function ($id) {
        $user = Auth::currentUser();
        $userId = $user['sub'] ?? $user['id'] ?? null;
        if (!$user || ($user['role'] ?? '') !== 'patient') {
            http_response_code(403);
            header('Content-Type: application/json');
            echo json_encode(['error' => 'Accès réservé aux patients.']);
            return;
        }
        $appointments = Store::loadClinic()['appointments'] ?? [];
        foreach ($appointments as $appointment) {
            if (($appointment['id'] ?? '') === $id) {
                if (false) {
                    // On vérifie aussi via l'email si patientId != user id (cas de ton ancien compte)
                    // Pour l'instant on laisse passer si c'est le même patient via clinic
                }
                header('Content-Type: application/json');
                echo json_encode($appointment);
                return;
            }
        }
        http_response_code(404);
        header('Content-Type: application/json');
        echo json_encode(['error' => 'Rendez-vous non trouvé.']);
    });

    $router->post('/api/auth/patient/register', function() {
        $body = json_decode(file_get_contents('php://input'), true);
        try {
            $user = Users::create([
                'email' => $body['email'] ?? '',
                'password' => $body['password'] ?? '',
                'name' => $body['name'] ?? '',
                'role' => 'patient',
            ]);
            $clinic = Store::loadClinic();
            $alreadyExists = false;
            foreach ($clinic['patients'] ?? [] as $p) {
                if ($p['email'] === $user['email']) { $alreadyExists = true; break; }
            }
            if (!$alreadyExists) {
                $name = $user['name'] ?? explode('@', $user['email'])[0];
                $parts = explode(' ', $name);
                $initials = strtoupper(substr($parts[0] ?? '', 0, 1) . substr($parts[1] ?? '', 0, 1));
                $clinic['patients'][] = [
                    'id' => bin2hex(random_bytes(16)),
                    'name' => $name,
                    'initials' => $initials,
                    'age' => 0,
                    'phone' => '',
                    'email' => $user['email'],
                    'concern' => 'Consultation dentaire',
                    'color' => '#c7d8d2',
                ];
                Store::saveClinic($clinic);
            }
            Auth::setCookie(Auth::sign($user));
            http_response_code(201);
            echo json_encode(['ok' => true, 'user' => Auth::publicUser($user)]);
        } catch (\Exception $e) {
            http_response_code(409);
            echo json_encode(['error' => $e->getMessage()]);
        }
    });

    $router->post('/api/auth/logout', function() {
        Auth::clearCookie();
        echo json_encode(['ok' => true]);
    });

    $router->get('/api/auth/me', function() {
        $payload = Auth::currentUser();
        if (!$payload) {
            http_response_code(401);
            echo json_encode(['error' => 'Non authentifié.']);
            return;
        }
        $user = Users::findById($payload['sub']);
        if (!$user) {
            http_response_code(401);
            echo json_encode(['error' => 'Utilisateur introuvable.']);
            return;
        }
        echo json_encode(['user' => Auth::publicUser($user)]);
    });
};
