<?php
namespace App\Utils;

class RateLimiter
{
    private static string $dir = __DIR__ . '/../../data/rate-limit';

    public static function check(string $key, int $max, int $windowSeconds): bool
    {
        if (!is_dir(self::$dir)) mkdir(self::$dir, 0700, true);

        $file = self::$dir . '/' . md5($key) . '.json';
        $now = time();
        $hits = [];

        if (file_exists($file)) {
            $hits = json_decode(file_get_contents($file), true) ?: [];
        }

        $hits = array_filter($hits, fn($t) => $now - $t < $windowSeconds);

        if (count($hits) >= $max) {
            return false;
        }

        $hits[] = $now;
        file_put_contents($file, json_encode(array_values($hits)));
        return true;
    }

    public static function cleanup(): void
    {
        if (!is_dir(self::$dir)) return;
        foreach (glob(self::$dir . '/*.json') as $file) {
            if (filemtime($file) < time() - 3600) unlink($file);
        }
    }
}
