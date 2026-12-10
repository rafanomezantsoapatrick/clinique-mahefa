<?php
namespace App\Data;

use App\Auth;

class Users
{
    public static function findByEmail(string $email): ?array
    {
        $users = Store::loadUsers();
        $email = strtolower(trim($email));
        foreach ($users as $u) {
            if (strtolower($u['email']) === $email) return $u;
        }
        return null;
    }

    public static function findById(string $id): ?array
    {
        $users = Store::loadUsers();
        foreach ($users as $u) {
            if ($u['id'] === $id) return $u;
        }
        return null;
    }

    public static function create(array $data): array
    {
        $users = Store::loadUsers();
        $email = strtolower(trim($data['email']));
        if (self::findByEmail($email)) {
            throw new \RuntimeException('Cet email est déjà utilisé.');
        }

        $user = [
            'id' => bin2hex(random_bytes(16)),
            'email' => $email,
            'hash' => Auth::hash($data['password']),
            'role' => $data['role'] ?? 'patient',
            'name' => $data['name'] ?? explode('@', $email)[0],
            'createdAt' => date('c'),
        ];
        $users[] = $user;
        Store::saveUsers($users);
        return $user;
    }

    public static function initAdmin(): void
    {
        $email = $_ENV['ADMIN_EMAIL'] ?? 'admin@cabinet.local';
        $password = $_ENV['ADMIN_PASSWORD'] ?? 'change-me-now';
        if (!self::findByEmail($email)) {
            self::create([
                'email' => $email,
                'password' => $password,
                'name' => 'Administrateur',
                'role' => 'admin',
            ]);
        }
        // echo désactivé : cassait le JSON de l'API
        // error_log("[users] " . count(Store::loadUsers()) . " utilisateur(s) chargé(s)");
    }
}
