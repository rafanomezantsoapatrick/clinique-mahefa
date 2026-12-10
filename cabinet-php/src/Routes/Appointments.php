<?php
use App\Auth;
use App\Data\Database;
use App\Utils\DateHelper;

return function($router) {
    $router->get('/api/appointments', function() {
        Auth::requireAdmin();
        $pdo = Database::getInstance();
        $stmt = $pdo->query("
            SELECT a.*, p.name as patient_name, p.initials, p.color
            FROM appointments a
            LEFT JOIN patients p ON a.patient_id = p.id
            ORDER BY a.date DESC, a.time DESC
        ");
        $appointments = $stmt->fetchAll();

        // Reformater pour correspondre à l'API attendue
        $result = array_map(function($a) {
            return [
                'id' => $a['id'],
                'patientId' => $a['patient_id'],
                'date' => $a['date'],
                'time' => $a['time'],
                'duration' => (int)$a['duration'],
                'type' => $a['type'],
                'practitioner' => $a['practitioner'],
                'status' => $a['status'],
                'room' => $a['room'],
                'patient' => $a['patient_name'] ? [
                    'id' => $a['patient_id'],
                    'name' => $a['patient_name'],
                    'initials' => $a['initials'],
                    'color' => $a['color'],
                ] : null,
            ];
        }, $appointments);

        echo json_encode($result);
    });

    $router->post('/api/appointments', function() {
        Auth::requireAdmin();
        $body = json_decode(file_get_contents('php://input'), true);

        $patientId = $body['patientId'] ?? '';
        $date = $body['date'] ?? '';
        $time = $body['time'] ?? '';
        $duration = (int)($body['duration'] ?? 30);
        $type = $body['type'] ?? 'Consultation dentaire';
        $practitioner = $body['practitioner'] ?? 'Dr. Claire Moreau';
        $room = $body['room'] ?? 'Cabinet 2';

        if (!$patientId || !$date || !$time) {
            http_response_code(400);
            echo json_encode(['error' => 'patientId, date et time sont requis.']);
            return;
        }
        if (!DateHelper::isValid($date) || !DateHelper::isValidTime($time)) {
            http_response_code(400);
            echo json_encode(['error' => 'Date ou heure invalide.']);
            return;
        }
        if ($date < DateHelper::today()) {
            http_response_code(400);
            echo json_encode(['error' => 'La date du rendez-vous ne peut pas être passée.']);
            return;
        }

        $pdo = Database::getInstance();

        // Vérifier que le patient existe
        $stmt = $pdo->prepare("SELECT * FROM patients WHERE id = ?");
        $stmt->execute([$patientId]);
        $patient = $stmt->fetch();

        if (!$patient) {
            http_response_code(404);
            echo json_encode(['error' => 'Patient inconnu.']);
            return;
        }

        // Détection de conflits
        $reqStart = (int)substr($time, 0, 2) * 60 + (int)substr($time, 3, 2);
        $reqEnd = $reqStart + $duration;

        $stmt = $pdo->prepare("
            SELECT * FROM appointments 
            WHERE date = ? AND status != 'cancelled' 
            AND (practitioner = ? OR room = ?)
        ");
        $stmt->execute([$date, $practitioner, $room]);
        $existing = $stmt->fetchAll();

        foreach ($existing as $a) {
            $start = (int)substr($a['time'], 0, 2) * 60 + (int)substr($a['time'], 3, 2);
            $end = $start + (int)$a['duration'];
            if ($reqStart < $end && $start < $reqEnd) {
                http_response_code(409);
                echo json_encode(['error' => 'Créneau déjà occupé.']);
                return;
            }
        }

        // Créer le rendez-vous
        $appointment = [
            'id' => bin2hex(random_bytes(16)),
            'patient_id' => $patientId,
            'date' => $date,
            'time' => $time,
            'duration' => $duration,
            'type' => $type,
            'practitioner' => $practitioner,
            'room' => $room,
            'status' => 'pending',
        ];

        $stmt = $pdo->prepare("
            INSERT INTO appointments (id, patient_id, date, time, duration, type, practitioner, room, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $appointment['id'], $appointment['patient_id'], $appointment['date'],
            $appointment['time'], $appointment['duration'], $appointment['type'],
            $appointment['practitioner'], $appointment['room'], $appointment['status']
        ]);

        http_response_code(201);
        echo json_encode(array_merge($appointment, ['patient' => $patient]));
    });

    $router->patch('/api/appointments/:id', function() {
        Auth::requireAdmin();
        $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        $id = basename($uri);
        $body = json_decode(file_get_contents('php://input'), true);
        $status = $body['status'] ?? '';

        if (!in_array($status, ['pending', 'confirmed', 'cancelled'], true)) {
            http_response_code(400);
            echo json_encode(['error' => 'Statut de rendez-vous invalide.']);
            return;
        }

        $pdo = Database::getInstance();

        $stmt = $pdo->prepare("SELECT * FROM appointments WHERE id = ?");
        $stmt->execute([$id]);
        $appointment = $stmt->fetch();

        if (!$appointment) {
            http_response_code(404);
            echo json_encode(['error' => 'Rendez-vous introuvable.']);
            return;
        }

        if ($appointment['status'] === 'cancelled' && $status !== 'cancelled') {
            http_response_code(409);
            echo json_encode(['error' => 'Un rendez-vous annulé ne peut pas être réactivé.']);
            return;
        }

        $stmt = $pdo->prepare("UPDATE appointments SET status = ? WHERE id = ?");
        $stmt->execute([$status, $id]);

        $appointment['status'] = $status;
        echo json_encode($appointment);
    });
};
