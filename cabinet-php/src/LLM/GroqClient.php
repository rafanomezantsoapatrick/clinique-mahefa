<?php
namespace App\LLM;

use GuzzleHttp\Client;

class GroqClient
{
    private Client $client;
    private string $apiKey;
    private string $apiUrl;
    private string $model;

    public function __construct()
    {
        $this->client = new Client();
        $this->apiKey = $_ENV['LLM_API_KEY'] ?? '';
        $this->apiUrl = $_ENV['LLM_API_URL'] ?? 'https://api.groq.com/openai/v1/chat/completions';
        $this->model = $_ENV['LLM_MODEL'] ?? 'openai/gpt-oss-20b';
    }

    public function ask(string $question, array $sources): ?string
    {
        if (!$this->apiKey) {
            error_log('[Groq] Clé API manquante');
            return null;
        }

        $context = '';
        foreach ($sources as $i => $s) {
            $context .= "[" . ($i + 1) . "] " . $s['title'] . "\n" . $s['text'] . "\n\n";
        }

        try {
            $response = $this->client->post($this->apiUrl, [
                'headers' => [
                    'Authorization' => "Bearer {$this->apiKey}",
                    'Content-Type' => 'application/json',
                ],
                'json' => [
                    'model' => $this->model,
                    'temperature' => 0.1,
                    'max_tokens' => 1024,
                    'reasoning_effort' => 'low',
                    'messages' => [
                        ['role' => 'system', 'content' => 'Tu es Clairon, un assistant IA intelligent. Tu réponds en français, uniquement à partir du contexte fourni.'],
                        ['role' => 'user', 'content' => "Contexte:\n{$context}\n\nQuestion: {$question}"],
                    ],
                ],
                'timeout' => 30,
            ]);

            $data = json_decode($response->getBody(), true);
            return $data['choices'][0]['message']['content'] ?? null;
        } catch (\Exception $e) {
            error_log('[Groq] Erreur: ' . $e->getMessage());
            return null;
        }
    }
}
