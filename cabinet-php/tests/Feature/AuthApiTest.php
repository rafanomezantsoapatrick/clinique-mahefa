<?php
namespace Tests\Feature;

use PHPUnit\Framework\TestCase;
use App\Config;

class AuthApiTest extends TestCase
{
    private string $baseUrl = 'http://localhost:8080';

    protected function setUp(): void
    {
        Config::load();

        // Vérifier que le serveur tourne
        $health = @file_get_contents($this->baseUrl . '/api/health');
        if ($health === false) {
            $this->markTestSkipped('Le serveur PHP n\'est pas lancé sur le port 8080. Lancez : docker run ... cabinet-php:test');
        }
    }

    private function post(string $path, array $data): array
    {
        $ch = curl_init($this->baseUrl . $path);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode($data),
            CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HEADER => true,
        ]);
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $headerSize = curl_getinfo($ch, CURLINFO_HEADER_SIZE);
        curl_close($ch);

        return [
            'code' => $httpCode,
            'headers' => substr($response, 0, $headerSize),
            'body' => json_decode(substr($response, $headerSize), true),
        ];
    }

    private function get(string $path, ?string $cookie = null): array
    {
        $ch = curl_init($this->baseUrl . $path);
        $headers = [];
        if ($cookie) $headers[] = "Cookie: {$cookie}";
        curl_setopt_array($ch, [
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HEADER => true,
        ]);
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $headerSize = curl_getinfo($ch, CURLINFO_HEADER_SIZE);
        curl_close($ch);

        return [
            'code' => $httpCode,
            'body' => json_decode(substr($response, $headerSize), true),
        ];
    }

    public function test_login_admin_success(): void
    {
        $res = $this->post('/api/auth/login', [
            'email' => 'admin@cabinet.local',
            'password' => 'MonMotDePasse2025',
        ]);

        $this->assertEquals(200, $res['code'], 'Le login admin doit renvoyer 200');
        $this->assertTrue($res['body']['ok'] ?? false);
        $this->assertEquals('admin', $res['body']['user']['role'] ?? '');
    }

    public function test_login_with_wrong_password(): void
    {
        $res = $this->post('/api/auth/login', [
            'email' => 'admin@cabinet.local',
            'password' => 'mauvais',
        ]);

        $this->assertEquals(401, $res['code'], 'Un mauvais mot de passe doit renvoyer 401');
        $this->assertArrayHasKey('error', $res['body']);
    }

    public function test_login_with_missing_fields(): void
    {
        $res = $this->post('/api/auth/login', []);
        $this->assertContains($res['code'], [400, 401], 'Champs manquants doivent renvoyer 400 ou 401');
    }

    public function test_me_without_cookie(): void
    {
        $res = $this->get('/api/auth/me');
        $this->assertEquals(401, $res['code'], 'Sans cookie, /me doit renvoyer 401');
    }

    public function test_me_with_cookie(): void
    {
        $login = $this->post('/api/auth/login', [
            'email' => 'admin@cabinet.local',
            'password' => 'MonMotDePasse2025',
        ]);

        preg_match('/Set-Cookie: (jwt=[^;]+)/i', $login['headers'], $matches);
        $cookie = $matches[1] ?? null;

        $this->assertNotNull($cookie, 'Le login doit créer un cookie JWT');

        $res = $this->get('/api/auth/me', $cookie);
        $this->assertEquals(200, $res['code']);
        $this->assertEquals('admin@cabinet.local', $res['body']['user']['email']);
    }
}
