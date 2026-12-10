<?php
namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use App\Data\Users;
use App\Config;

class UsersTest extends TestCase
{
    protected function setUp(): void
    {
        Config::load();
    }

    public function test_find_admin_by_email(): void
    {
        $user = Users::findByEmail('admin@cabinet.local');
        $this->assertNotNull($user);
        $this->assertEquals('admin@cabinet.local', $user['email']);
        $this->assertEquals('admin', $user['role']);
    }

    public function test_find_unknown_email_returns_null(): void
    {
        $this->assertNull(Users::findByEmail('inexistant@cabinet.local'));
    }

    public function test_find_by_id(): void
    {
        $admin = Users::findByEmail('admin@cabinet.local');
        $this->assertNotNull($admin);
        $found = Users::findById($admin['id']);
        $this->assertNotNull($found);
        $this->assertEquals($admin['email'], $found['email']);
    }

    public function test_find_unknown_id_returns_null(): void
    {
        $this->assertNull(Users::findById('inexistant-id'));
    }

    public function test_create_user(): void
    {
        $email = 'test-' . time() . '@phpunit.fr';
        $user = Users::create([
            'email' => $email,
            'password' => 'motdepasse123',
            'name' => 'Test PHPUnit',
            'role' => 'patient',
        ]);
        $this->assertEquals($email, $user['email']);
        $this->assertEquals('patient', $user['role']);
        $this->assertEquals('Test PHPUnit', $user['name']);
        $this->assertArrayHasKey('hash', $user);
    }

    public function test_create_duplicate_email_throws(): void
    {
        $this->expectException(\RuntimeException::class);
        Users::create([
            'email' => 'admin@cabinet.local',
            'password' => 'motdepasse123',
            'name' => 'Duplicate',
            'role' => 'patient',
        ]);
    }
}
