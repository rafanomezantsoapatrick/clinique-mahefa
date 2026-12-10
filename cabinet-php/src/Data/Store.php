<?php
namespace App\Data;

use App\Config;

class Store
{
    private static function lockFile(): string
    {
        $dir = dirname(Config::dataPath());
        if (!is_dir($dir)) {
            mkdir($dir, 0777, true);
        }
        return $dir . '/.write.lock';
    }

    public static function readJson(string $path): array
    {
        if (!file_exists($path)) return [];
        $content = file_get_contents($path);
        $data = json_decode($content, true);
        return is_array($data) ? $data : [];
    }

    public static function writeJson(string $path, array $data): void
    {
        $dir = dirname($path);
        if (!is_dir($dir)) {
            mkdir($dir, 0777, true);
        }
        $tmp = $path . '.tmp';
        file_put_contents($tmp, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
        rename($tmp, $path);
    }

    public static function withLock(callable $fn)
    {
        $fp = fopen(self::lockFile(), 'c');
        if (!$fp) throw new \RuntimeException('Impossible d\'ouvrir le fichier de lock.');
        flock($fp, LOCK_EX);
        try {
            return $fn();
        } finally {
            flock($fp, LOCK_UN);
            fclose($fp);
        }
    }

    public static function loadClinic(): array
    {
        return self::readJson(Config::dataPath());
    }

    public static function saveClinic(array $data): void
    {
        self::withLock(function() use ($data) {
            self::writeJson(Config::dataPath(), $data);
        });
    }

    public static function loadUsers(): array
    {
        return self::readJson(Config::usersPath());
    }

    public static function saveUsers(array $users): void
    {
        self::withLock(function() use ($users) {
            self::writeJson(Config::usersPath(), $users);
        });
    }
}
