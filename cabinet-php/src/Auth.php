<?php
namespace App;

use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use App\Data\Store;

class Auth
{
    public static function hash(string $password): string
    {
        return password_hash($password, PASSWORD_BCRYPT, ['cost' => 10]);
    }

    public static function verify(string $password, string $hash): bool
    {
        return password_verify($password, $hash);
    }

    public static function sign(array $user): string
    {
        return JWT::encode([
            'sub' => $user['id'],
            'email' => $user['email'],
            'role' => $user['role'],
            'iat' => time(),
            'exp' => time() + (7 * 24 * 60 * 60),
        ], $_ENV['JWT_SECRET'], 'HS256');
    }

    public static function setCookie(string $token): void
    {
        setcookie('jwt', $token, [
            'expires' => time() + (7 * 24 * 60 * 60),
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Strict',
            'secure' => ($_ENV['APP_ENV'] ?? 'dev') === 'production',
        ]);
    }

    public static function clearCookie(): void
    {
        setcookie('jwt', '', [
            'expires' => time() - 3600,
            'path' => '/',
            'httponly' => true,
        ]);
    }

    public static function verifyToken(string $token): ?array
    {
        try {
            $payload = JWT::decode($token, new Key($_ENV['JWT_SECRET'], 'HS256'));
            return (array) $payload;
        } catch (\Exception $e) {
            return null;
        }
    }

    public static function currentUser(): ?array
    {
        $token = $_COOKIE['jwt'] ?? null;
        if (!$token) return null;
        return self::verifyToken($token);
    }

    public static function requireAuth(): array
    {
        $user = self::currentUser();
        if (!$user) {
            http_response_code(401);
            echo json_encode(['error' => 'Non authentifié.']);
            exit;
        }
        return $user;
    }

    public static function requireAdmin(): array
    {
        $user = self::requireAuth();
        if (($user['role'] ?? '') !== 'admin') {
            http_response_code(403);
            echo json_encode(['error' => 'Accès réservé aux administrateurs.']);
            exit;
        }
        return $user;
    }

    public static function requirePatient(): array
    {
        $user = self::requireAuth();
        if (($user['role'] ?? '') !== 'patient') {
            http_response_code(403);
            echo json_encode(['error' => 'Accès réservé aux patients.']);
            exit;
        }
        return $user;
    }

    public static function publicUser(array $user): array
    {
        return [
            'id' => $user['id'],
            'email' => $user['email'],
            'name' => $user['name'] ?? '',
            'role' => $user['role'],
        ];
    }
}
