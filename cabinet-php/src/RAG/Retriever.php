<?php
namespace App\RAG;

use App\Data\Store;

class Retriever
{
    public static function getKnowledgeBase(): array
    {
        $pdo = \App\Data\Database::getInstance();
        $stmt = $pdo->query("SELECT * FROM documents WHERE rag_enabled = 1");
        $docs = $stmt->fetchAll();

        $result = array_map(function($d) {
            return [
                "id" => $d["id"],
                "title" => $d["title"],
                "text" => $d["text"],
                "builtIn" => (bool)$d["built_in"],
                "ragEnabled" => (bool)$d["rag_enabled"],
            ];
        }, $docs);

        $chunks = [];
        foreach ($result as $doc) {
            $chunks = array_merge($chunks, Chunker::chunk($doc));
        }
        return $chunks;
    }

    public static function retrieve(string $query): array
    {
        $knowledgeBase = self::getKnowledgeBase();
        if (empty($knowledgeBase)) return ['docs' => [], 'confidence' => 0];

        $normalized = BM25::normalize($query);
        $terms = array_values(array_filter(explode(' ', $normalized), function($t) {
            return strlen($t) > 1 && !in_array($t, BM25::stopWords(), true);
        }));
        if (empty($terms)) return ['docs' => [], 'confidence' => 0];

        $index = BM25::buildIndex($knowledgeBase);
        $scores = [];
        foreach ($knowledgeBase as $i => $_) {
            $scores[$i] = BM25::score($terms, $i, $index);
        }

        $maxScore = max($scores) ?: 1e-6;
        $results = [];
        foreach ($knowledgeBase as $i => $doc) {
            $lexNorm = $scores[$i] / $maxScore;
            $results[] = array_merge($doc, [
                'score' => $lexNorm,
                'lexical' => $lexNorm,
                'semantic' => 0,
            ]);
        }

        usort($results, fn($a, $b) => $b['score'] <=> $a['score']);
        $top = array_slice($results, 0, 4);
        $top = array_filter($top, fn($d) => $d['score'] >= 0.05);

        $confidence = empty($top) ? 0 : min(1, $top[0]['score'] / 2.2);

        return ['docs' => array_values($top), 'confidence' => $confidence];
    }
}
