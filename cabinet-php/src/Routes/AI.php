<?php
use App\RAG\Retriever;
use App\LLM\GroqClient;
use App\Utils\RateLimiter;

return function($router) {
    $router->get('/api/health/ai', function() {
        $key = $_ENV['LLM_API_KEY'] ?? getenv('LLM_API_KEY') ?? '';
        echo json_encode([
            'available' => !empty($key),
            'provider' => 'Groq',
            'model' => $_ENV['LLM_MODEL'] ?? getenv('LLM_MODEL') ?? 'openai/gpt-oss-20b'
        ]);
    });
    $router->post('/api/ai/ask', function() {
        $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        if (!RateLimiter::check("ai:{$ip}", 20, 60)) {
            http_response_code(429);
            echo json_encode(['error' => 'Trop de questions. Réessayez dans une minute.']);
            return;
        }

        $body = json_decode(file_get_contents('php://input'), true);
        $question = trim($body['question'] ?? '');
        if (!$question) {
            http_response_code(400);
            echo json_encode(['error' => 'La question est requise.']);
            return;
        }

        $t0 = microtime(true);
        $result = Retriever::retrieve($question);
        $sources = $result['docs'];

        $answer = null;
        $mode = 'no-answer';

        if (!empty($sources)) {
            $llm = new GroqClient();
            $answer = $llm->ask($question, $sources);
            if ($answer) {
                $mode = 'groq-rag';
            } else {
                $answer = $sources[0]['text'];
                $mode = 'retrieval-only';
            }
        } else {
            $answer = 'Je ne trouve pas cette information dans les documents du cabinet.';
        }

        echo json_encode([
            'answer' => $answer,
            'sources' => array_map(fn($s) => [
                'id' => $s['id'],
                'title' => $s['title'],
                'score' => round($s['score'], 3),
            ], $sources),
            'mode' => $mode,
            'confidence' => round($result['confidence'], 3),
            'latencyMs' => (int)((microtime(true) - $t0) * 1000),
        ]);
    });
};
