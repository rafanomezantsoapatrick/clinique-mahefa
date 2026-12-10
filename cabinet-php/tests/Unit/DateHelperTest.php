<?php
namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use App\Utils\DateHelper;

class DateHelperTest extends TestCase
{
    public function test_is_valid_time_with_correct_format(): void
    {
        $this->assertTrue(DateHelper::isValidTime('09:30'));
        $this->assertTrue(DateHelper::isValidTime('23:59'));
        $this->assertTrue(DateHelper::isValidTime('00:00'));
    }

    public function test_is_valid_time_with_incorrect_format(): void
    {
        $this->assertFalse(DateHelper::isValidTime('9:30'));
        $this->assertFalse(DateHelper::isValidTime('24:00'));
        $this->assertFalse(DateHelper::isValidTime('abc'));
        $this->assertFalse(DateHelper::isValidTime(''));
    }

    public function test_is_valid_date(): void
    {
        $this->assertTrue(DateHelper::isValid('2026-12-15'));
        $this->assertFalse(DateHelper::isValid('2026-13-01'));
        $this->assertFalse(DateHelper::isValid('15/12/2026'));
    }

    public function test_today_returns_iso_date(): void
    {
        $today = DateHelper::today();
        $this->assertMatchesRegularExpression('/^\d{4}-\d{2}-\d{2}$/', $today);
        $this->assertEquals(date('Y-m-d'), $today);
    }

    public function test_now_returns_time(): void
    {
        $now = DateHelper::now();
        $this->assertMatchesRegularExpression('/^\d{2}:\d{2}$/', $now);
    }

    public function test_at_offset(): void
    {
        $tomorrow = DateHelper::atOffset(1);
        $yesterday = DateHelper::atOffset(-1);
        $this->assertMatchesRegularExpression('/^\d{4}-\d{2}-\d{2}$/', $tomorrow);
        $this->assertNotEquals($yesterday, $tomorrow);
    }
}
