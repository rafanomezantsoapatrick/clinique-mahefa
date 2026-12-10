<?php
namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use App\Config;

class ConfigTest extends TestCase
{
    public function test_data_path_returns_absolute(): void
    {
        Config::load();
        $path = Config::dataPath();
        $this->assertStringStartsWith('/', $path);
        $this->assertStringEndsWith('clinic-data.json', $path);
    }

    public function test_users_path(): void
    {
        Config::load();
        $this->assertStringEndsWith('users.json', Config::usersPath());
    }

    public function test_faq_path(): void
    {
        Config::load();
        $this->assertStringEndsWith('faq.txt', Config::faqPath());
    }

    public function test_get_returns_default(): void
    {
        Config::load();
        $this->assertEquals('default', Config::get('INEXISTANT', 'default'));
    }
}
