<?php
use App\Auth;
use App\Data\Store;
use App\Utils\DateHelper;

return function($router) {
    $router->get('/api/appointments', function() {
        Auth::requireAdmin();
        $data = Store::loadClinic();
        $appointments = $data['appointments'] ?? [];
        // Joindre le patient
        foreach ($appointments as &$a) {
            foreach ($data['patients'] as $p) {
                if ($p['id'] === $a['patientId']) { $a['patient'] = $p; break; }
            }
        }
        echo json_encode(array_values($appointments));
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

        $data = Store::loadClinic();
        $patient = null;
        foreach ($data['patients'] as $p) {
            if ($p['id'] === $patientId) { $patient = $p; break; }
        }
        if (!$patient) {
            http_response_code(404);
            echo json_encode(['error' => 'Patient inconnu.']);
            return;
        }

        // Conflits
        $reqStart = (int)substr($time, 0, 2) * 60 + (int)substr($time, 3, 2);
        $reqEnd = $reqStart + $duration;
        foreach ($data['appointments'] as $a) {
            if ($a['date'] !== $date || $a['status'] === 'cancelled') continue;
            if ($a['practitioner'] !== $practitioner && $a['room'] !== $room) continue;
            $start = (int)substr($a['time'], 0, 2) * 60 + (int)substr($a['time'], 3, 2);
            $end = $start + $a['duration'];
            if ($reqStart < $end && $start < $reqEnd) {
                http_response_code(409);
                echo json_encode(['error' => 'Créneau déjà occupé.']);
                return;
            }
        }

        $appointment = [
            'id' => bin2hex(random_bytes(16)),
            'patientId' => $patientId,
            'date' => $date,
            'time' => $time,
            'duration' => $duration,
            'type' => $type,
            'practitioner' => $practitioner,
            'room' => $room,
            'status' => 'pending',
        ];
        $data['appointments'][] = $appointment;
        Store::saveClinic($data);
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

        $data = Store::loadClinic();
        foreach ($data['appointments'] as &$a) {
            if ($a['id'] === $id) {
                if ($a['status'] === 'cancelled' && $status !== 'cancelled') {
                    http_response_code(409);
                    echo json_encode(['error' => 'Un rendez-vous annulé ne peut pas être réactivé.']);
                    return;
                }
                $a['status'] = $status;
                Store::saveClinic($data);
                echo json_encode($a);
                return;
            }
        }
        http_response_code(404);
        echo json_encode(['error' => 'Rendez-vous introuvable.']);
    });
};
