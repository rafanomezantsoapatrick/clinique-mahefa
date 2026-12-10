<?php
use App\Auth;
use App\Data\Store;

return function($router) {
    $router->get('/api/patient/appointments', function() {
        $user = Auth::requirePatient();
        $data = Store::loadClinic();
        $patient = null;
        foreach ($data['patients'] as $p) {
            if ($p['email'] === $user['email']) { $patient = $p; break; }
        }
        if (!$patient) { echo json_encode([]); return; }
        $mine = array_filter($data['appointments'], fn($a) => $a['patientId'] === $patient['id']);
        echo json_encode(array_values($mine));
    });

    $router->post('/api/patient/appointments', function() {
        $user = Auth::requirePatient();
        $body = json_decode(file_get_contents('php://input'), true);

        $date = $body['date'] ?? '';
        $time = $body['time'] ?? '';
        $type = $body['type'] ?? 'Consultation dentaire';

        if (!$date || !$time || !$type) {
            http_response_code(400);
            echo json_encode(['error' => 'date, time et type sont requis.']);
            return;
        }

        $data = Store::loadClinic();
        $patient = null;
        foreach ($data['patients'] as $p) {
            if ($p['email'] === $user['email']) { $patient = $p; break; }
        }
        if (!$patient) {
            http_response_code(404);
            echo json_encode(['error' => 'Profil patient introuvable.']);
            return;
        }

        $appointment = [
            'id' => bin2hex(random_bytes(16)),
            'patientId' => $patient['id'],
            'date' => $date,
            'time' => $time,
            'duration' => 30,
            'type' => $type,
            'practitioner' => 'Dr. Claire Moreau',
            'room' => 'Cabinet 2',
            'status' => 'pending',
        ];
        $data['appointments'][] = $appointment;
        Store::saveClinic($data);
        http_response_code(201);
        echo json_encode(array_merge($appointment, ['patient' => $patient]));
    });
};
