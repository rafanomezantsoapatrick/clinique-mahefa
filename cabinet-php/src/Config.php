<?php
namespace App;

use Dotenv\Dotenv;

class Config
{
    public static function load(): void
    {
        if (file_exists(__DIR__ . '/../.env')) {
            $dotenv = Dotenv::createImmutable(__DIR__ . '/..');
        $dotenv->load();
        }

        date_default_timezone_set($_ENV['CLINIC_TZ'] ?? 'Europe/Paris');
    }

    public static function get(string $key, ?string $default = null): ?string
    {
        return $_ENV[$key] ?? $default;
    }

    /**
     * Retourne le chemin absolu vers data/clinic-data.json
     */
    public static function dataPath(): string
    {
        $path = $_ENV['CLINIC_DATA_PATH'] ?? 'data/clinic-data.json';
        return self::absolutePath($path);
    }

    /**
     * Retourne le chemin absolu vers data/users.json
     */
    public static function usersPath(): string
    {
        $path = $_ENV['CLINIC_USERS_PATH'] ?? 'data/users.json';
        return self::absolutePath($path);
    }

    /**
     * Retourne le chemin absolu vers AI-service/faq.txt
     */
    public static function faqPath(): string
    {
        $path = $_ENV['FAQ_PATH'] ?? 'AI-service/faq.txt';
        return self::absolutePath($path);
    }

    /**
     * Convertit un chemin relatif en chemin absolu basé sur la racine du projet
     */
    private static function absolutePath(string $path): string
    {
        // Si c'est déjà absolu, on le garde
        if (str_starts_with($path, '/')) {
            return $path;
        }

        // Sinon, on le résout depuis la racine du projet (src/.. = racine)
        $root = realpath(__DIR__ . '/..');
        return $root . '/' . ltrim($path, './');
    }
}
