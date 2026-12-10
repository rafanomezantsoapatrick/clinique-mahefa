<?php
namespace Tests\Feature;

use PHPUnit\Framework\TestCase;
use App\Config;

class AiApiTest extends TestCase
{
    private string $baseUrl = 'http://localhost:8080';

    protected function setUp(): void
    {
        Config::load();

        $health = @file_get_contents($this->baseUrl . '/api/health');
        if ($health === false) {
            $this->markTestSkipped('Le serveur PHP n\'est pas lancé.');
        }
    }

    private function post(string $path, array $data): array
    {
        $ch = curl_init($this->baseUrl . $path);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode($data),
            CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
        ]);
        $response = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        return ['code' => $code, 'body' => json_decode($response, true)];
    }

    public function test_ai_ask_with_empty_question(): void
    {
        $res = $this->post('/api/ai/ask', ['question' => '']);
        $this->assertEquals(400, $res['code'], 'Une question vide doit renvoyer 400');
    }

    public function test_ai_ask_with_valid_question(): void
    {
        $res = $this->post('/api/ai/ask', [
            'question' => 'Quels soins proposez-vous ?'
        ]);

        $this->assertEquals(200, $res['code']);
        $this->assertArrayHasKey('answer', $res['body']);
        $this->assertArrayHasKey('mode', $res['body']);
        $this->assertArrayHasKey('sources', $res['body']);
        $this->assertNotEmpty($res['body']['answer']);

        // Le mode doit être 'groq-rag' ou 'retrieval-only'
        $this->assertContains($res['body']['mode'], ['groq-rag', 'retrieval-only', 'no-answer']);
    }

    public function test_ai_ask_with_conversational_question(): void
    {
        $res = $this->post('/api/ai/ask', ['question' => 'bonjour']);

        $this->assertEquals(200, $res['code']);
        $this->assertContains($res['body']['mode'] ?? '', ['conversational', 'groq-rag', 'retrieval-only']);
    }
}
