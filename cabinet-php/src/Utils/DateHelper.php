<?php
namespace App\Utils;

class DateHelper
{
    public static function today(): string
    {
        return date('Y-m-d');
    }

    public static function now(): string
    {
        return date('H:i');
    }

    public static function atOffset(int $offset): string
    {
        return date('Y-m-d', strtotime(($offset >= 0 ? '+' : '') . $offset . ' days'));
    }

    public static function isValid(string $date): bool
    {
        $d = \DateTime::createFromFormat('Y-m-d', $date);
        return $d && $d->format('Y-m-d') === $date;
    }

    public static function isValidTime(string $time): bool
    {
        return (bool) preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $time);
    }
}
