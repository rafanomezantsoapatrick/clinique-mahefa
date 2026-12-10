<?php
namespace Tests\Feature;

use PHPUnit\Framework\TestCase;
use App\Config;

class AppointmentsApiTest extends TestCase
{
    private string $baseUrl = 'http://localhost:8080';
    private ?string $cookie = null;

    protected function setUp(): void
    {
        Config::load();

        $health = @file_get_contents($this->baseUrl . '/api/health');
        if ($health === false) {
            $this->markTestSkipped('Le serveur PHP n\'est pas lancé.');
        }

        $ch = curl_init($this->baseUrl . '/api/auth/login');
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode([
                'email' => 'admin@cabinet.local',
                'password' => 'MonMotDePasse2025',
            ]),
            CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HEADER => true,
        ]);
        $response = curl_exec($ch);
        preg_match('/Set-Cookie: (jwt=[^;]+)/i', $response, $matches);
        $this->cookie = $matches[1] ?? null;
        curl_close($ch);
    }

    private function request(string $method, string $path, ?array $data = null): array
    {
        $ch = curl_init($this->baseUrl . $path);
        $headers = ["Cookie: {$this->cookie}"];
        if ($data) $headers[] = 'Content-Type: application/json';

        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST => $method,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true,
        ]);
        if ($data) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
        }
        $response = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        return ['code' => $code, 'body' => json_decode($response, true)];
    }

    private function randomSlot(): array
    {
        // Date aléatoire entre +30 et +90 jours
        $days = rand(30, 90);
        $date = date('Y-m-d', strtotime("+{$days} days"));
        // Heure aléatoire (mais dans les heures d'ouverture)
        $hours = ['09:00','09:30','10:00','10:30','11:00','11:30','14:00','14:30','15:00','15:30','16:00','16:30','17:00'];
        $time = $hours[array_rand($hours)];
        return ['date' => $date, 'time' => $time];
    }

    public function test_get_appointments_with_auth(): void
    {
        $res = $this->request('GET', '/api/appointments');
        $this->assertEquals(200, $res['code']);
        $this->assertIsArray($res['body']);
    }

    public function test_create_appointment(): void
    {
        $patients = $this->request('GET', '/api/patients');
        $this->assertNotEmpty($patients['body']);
        $patientId = $patients['body'][0]['id'];

        $slot = $this->randomSlot();
        $data = [
            'patientId' => $patientId,
            'date' => $slot['date'],
            'time' => $slot['time'],
            'duration' => 30,
            'type' => 'Consultation dentaire',
            'practitioner' => 'Dr. Test',
            'room' => 'Cabinet Test',
        ];

        $res = $this->request('POST', '/api/appointments', $data);
        $this->assertEquals(201, $res['code'], 'La création doit renvoyer 201');
        $this->assertEquals($data['date'], $res['body']['date']);
        $this->assertEquals($data['time'], $res['body']['time']);
        $this->assertEquals('pending', $res['body']['status']);
    }

    public function test_create_appointment_with_invalid_date(): void
    {
        $patients = $this->request('GET', '/api/patients');
        $patientId = $patients['body'][0]['id'];

        $res = $this->request('POST', '/api/appointments', [
            'patientId' => $patientId,
            'date' => '2020-01-01',
            'time' => '15:00',
            'duration' => 30,
            'type' => 'Consultation dentaire',
            'practitioner' => 'Dr. Test',
            'room' => 'Cabinet Test',
        ]);

        $this->assertEquals(400, $res['code'], 'Une date passée doit renvoyer 400');
    }

    public function test_change_appointment_status(): void
    {
        $patients = $this->request('GET', '/api/patients');
        $patientId = $patients['body'][0]['id'];

        // Créer un nouveau RDV avec un créneau unique
        $slot = $this->randomSlot();
        $create = $this->request('POST', '/api/appointments', [
            'patientId' => $patientId,
            'date' => $slot['date'],
            'time' => $slot['time'],
            'duration' => 30,
            'type' => 'Suivi dentaire',
            'practitioner' => 'Dr. Test Statut',
            'room' => 'Cabinet Statut',
        ]);
        $this->assertEquals(201, $create['code'], 'La création doit renvoyer 201');

        $appointmentId = $create['body']['id'];

        // Passer le statut à 'confirmed'
        $res = $this->request('PATCH', "/api/appointments/{$appointmentId}", [
            'status' => 'confirmed'
        ]);

        $this->assertEquals(200, $res['code']);
        $this->assertEquals('confirmed', $res['body']['status']);
    }
}
