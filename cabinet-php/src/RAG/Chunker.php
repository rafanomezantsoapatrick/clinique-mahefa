<?php
namespace App\RAG;

class Chunker
{
    public static function chunk(array $doc, int $maxLength = 800): array
    {
        $text = $doc['text'] ?? '';
        if (strlen($text) <= $maxLength) return [$doc];

        $chunks = [];
        $start = 0;
        while ($start < strlen($text)) {
            $end = $start + $maxLength;
            if ($end < strlen($text)) {
                $nextSpace = strpos($text, ' ', $end);
                if ($nextSpace !== false && $nextSpace < $end + 100) {
                    $end = $nextSpace;
                }
            }
            $chunks[] = [
                'id' => $doc['id'] . '-chunk-' . count($chunks),
                'title' => $doc['title'] . ' (partie ' . (count($chunks) + 1) . ')',
                'text' => substr($text, $start, $end - $start),
                'builtIn' => $doc['builtIn'] ?? false,
                'ragEnabled' => $doc['ragEnabled'] ?? true,
            ];
            $start = $end;
        }
        return $chunks;
    }
}
