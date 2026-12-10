<?php
namespace Tests\Feature;

use PHPUnit\Framework\TestCase;
use App\Config;

class PatientsApiTest extends TestCase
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

        // Se connecter en admin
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

    public function test_get_patients_with_auth(): void
    {
        $ch = curl_init($this->baseUrl . '/api/patients');
        curl_setopt_array($ch, [
            CURLOPT_HTTPHEADER => ["Cookie: {$this->cookie}"],
            CURLOPT_RETURNTRANSFER => true,
        ]);
        $response = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        $this->assertEquals(200, $code);
        $patients = json_decode($response, true);
        $this->assertIsArray($patients);
    }

    public function test_get_patients_without_auth(): void
    {
        $ch = curl_init($this->baseUrl . '/api/patients');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
        ]);
        $response = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        $this->assertEquals(401, $code, 'Sans cookie, /api/patients doit renvoyer 401');
    }

    public function test_create_patient(): void
    {
        $data = [
            'name' => 'Test Patient PHPUnit',
            'age' => 30,
            'phone' => '0340000000',
            'email' => 'test-' . time() . '@phpunit.fr',
            'concern' => 'Consultation dentaire',
        ];

        $ch = curl_init($this->baseUrl . '/api/patients');
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode($data),
            CURLOPT_HTTPHEADER => [
                'Content-Type: application/json',
                "Cookie: {$this->cookie}",
            ],
            CURLOPT_RETURNTRANSFER => true,
        ]);
        $response = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        $this->assertEquals(201, $code, 'La création doit renvoyer 201');
        $patient = json_decode($response, true);
        $this->assertEquals('Test Patient PHPUnit', $patient['name']);
        $this->assertEquals(30, $patient['age']);
    }
}
