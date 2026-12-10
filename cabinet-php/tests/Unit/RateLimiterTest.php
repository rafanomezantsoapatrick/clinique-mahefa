<?php
namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use App\Utils\RateLimiter;

class RateLimiterTest extends TestCase
{
    public function test_first_request_is_allowed(): void
    {
        $key = 'test-' . time() . '-' . rand();
        $this->assertTrue(RateLimiter::check($key, 5, 60));
    }

    public function test_limit_is_enforced(): void
    {
        $key = 'test-limit-' . time() . '-' . rand();
        for ($i = 0; $i < 3; $i++) {
            $this->assertTrue(RateLimiter::check($key, 3, 60));
        }
        $this->assertFalse(RateLimiter::check($key, 3, 60));
    }
}
