<?php
namespace App\RAG;

class BM25
{
    public static function buildIndex(array $docs): array
    {
        $tokenized = [];
        $df = [];

        foreach ($docs as $doc) {
            $text = self::normalize(($doc['title'] ?? '') . ' ' . ($doc['text'] ?? ''));
            $tokens = array_values(array_filter(explode(' ', $text), function($t) {
                return strlen($t) > 1 && !in_array($t, self::stopWords(), true);
            }));
            $tokenized[] = $tokens;
            foreach (array_unique($tokens) as $t) {
                $df[$t] = ($df[$t] ?? 0) + 1;
            }
        }

        $N = count($docs);
        $avgdl = 0;
        foreach ($tokenized as $t) $avgdl += count($t);
        $avgdl = $avgdl / max(1, $N);

        $idf = [];
        foreach ($df as $term => $n) {
            $idf[$term] = log(1 + ($N - $n + 0.5) / ($n + 0.5));
        }

        return [
            'tokenized' => $tokenized,
            'avgdl' => $avgdl,
            'k1' => 1.5,
            'b' => 0.75,
            'idf' => $idf,
        ];
    }

    public static function score(array $queryTerms, int $docIdx, array $index): float
    {
        $tokens = $index['tokenized'][$docIdx] ?? [];
        $dl = count($tokens) ?: 1;
        $tf = array_count_values($tokens);
        $score = 0.0;

        foreach ($queryTerms as $term) {
            $f = $tf[$term] ?? 0;
            if ($f === 0) continue;
            $idf = $index['idf'][$term] ?? 0;
            $score += $idf * ($f * ($index['k1'] + 1)) /
                ($f + $index['k1'] * (1 - $index['b'] + $index['b'] * $dl / $index['avgdl']));
        }
        return $score;
    }

    public static function normalize(string $s): string
    {
        $s = mb_strtolower($s, 'UTF-8');
        $s = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s);
        $s = preg_replace('/[^a-z0-9\s]/', ' ', $s);
        return trim(preg_replace('/\s+/', ' ', $s));
    }

    public static function stopWords(): array
    {
        return ['que', 'doit', 'une', 'un', 'des', 'les', 'pour', 'dans', 'sur', 'est',
                'le', 'la', 'du', 'de', 'patient', 'avec', 'sans', 'plus', 'oui', 'non',
                'comment', 'quand', 'ou', 'et', 'je', 'tu', 'nous', 'vous', 'votre',
                'notre', 'son', 'sa', 'ses', 'sont', 'peut', 'peuvent', 'quel', 'quelle'];
    }
}
