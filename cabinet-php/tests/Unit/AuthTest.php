<?php
namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use App\Auth;
use App\Config;

class AuthTest extends TestCase
{
    protected function setUp(): void
    {
        // Toujours définir JWT_SECRET (pour le CI et le local)
        if (empty($_ENV['JWT_SECRET'])) {
            $_ENV['JWT_SECRET'] = 'test-secret-for-ci-0123456789abcdef0123456789abcdef';
        }
    }

    public function test_hash_and_verify(): void
    {
        $password = 'MonMotDePasse2025';
        $hash = Auth::hash($password);
        $this->assertNotEquals($password, $hash);
        $this->assertTrue(Auth::verify($password, $hash));
        $this->assertFalse(Auth::verify('mauvais', $hash));
    }

    public function test_sign_and_verify_token(): void
    {
        $user = ['id' => 'abc123', 'email' => 'test@test.fr', 'role' => 'patient'];
        $token = Auth::sign($user);
        $this->assertNotEmpty($token);

        $payload = Auth::verifyToken($token);
        $this->assertNotNull($payload);
        $this->assertEquals('abc123', $payload['sub']);
        $this->assertEquals('test@test.fr', $payload['email']);
        $this->assertEquals('patient', $payload['role']);
    }

    public function test_invalid_token_returns_null(): void
    {
        $this->assertNull(Auth::verifyToken('token.invalide.ici'));
    }

    public function test_public_user(): void
    {
        $user = ['id' => '1', 'email' => 'a@b.fr', 'name' => 'Test', 'role' => 'admin', 'hash' => 'secret'];
        $public = Auth::publicUser($user);
        $this->assertArrayNotHasKey('hash', $public);
        $this->assertEquals('Test', $public['name']);
    }

    public function test_current_user_without_cookie(): void
    {
        $savedCookie = $_COOKIE['jwt'] ?? null;
        unset($_COOKIE['jwt']);
        $this->assertNull(Auth::currentUser());
        if ($savedCookie) $_COOKIE['jwt'] = $savedCookie;
    }

    public function test_current_user_with_cookie(): void
    {
        $user = ['id' => 'u1', 'email' => 'test@test.fr', 'role' => 'patient'];
        $token = Auth::sign($user);
        $savedCookie = $_COOKIE['jwt'] ?? null;
        $_COOKIE['jwt'] = $token;
        $current = Auth::currentUser();
        $this->assertNotNull($current);
        $this->assertEquals('test@test.fr', $current['email']);
        if ($savedCookie) $_COOKIE['jwt'] = $savedCookie;
        else unset($_COOKIE['jwt']);
    }

    public function test_clear_cookie(): void
    {
        if (headers_sent()) {
            $this->markTestSkipped('Headers déjà envoyés');
        }
        Auth::clearCookie();
        $this->assertTrue(true);
    }
}
