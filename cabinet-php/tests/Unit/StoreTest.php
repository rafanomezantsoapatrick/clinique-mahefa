<?php
namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use App\Data\Store;
use App\Config;

class StoreTest extends TestCase
{
    protected function setUp(): void
    {
        Config::load();
    }

    public function test_read_nonexistent_file_returns_empty(): void
    {
        $result = Store::readJson('/tmp/inexistant-' . time() . '.json');
        $this->assertEquals([], $result);
    }

    public function test_write_and_read(): void
    {
        $file = '/tmp/test-store-' . time() . '.json';
        Store::writeJson($file, ['key' => 'value']);
        $this->assertEquals(['key' => 'value'], Store::readJson($file));
        unlink($file);
    }

    public function test_with_lock(): void
    {
        $result = Store::withLock(fn() => 'locked');
        $this->assertEquals('locked', $result);
    }

    public function test_load_clinic_returns_array(): void
    {
        $data = Store::loadClinic();
        $this->assertIsArray($data);
    }

    public function test_load_users_returns_array(): void
    {
        $data = Store::loadUsers();
        $this->assertIsArray($data);
    }
}
