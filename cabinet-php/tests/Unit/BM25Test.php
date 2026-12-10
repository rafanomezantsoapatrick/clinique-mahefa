<?php
namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use App\RAG\BM25;

class BM25Test extends TestCase
{
    public function test_normalize_removes_accents(): void
    {
        $this->assertEquals('detartrage', BM25::normalize('Détartrage'));
        $this->assertEquals('carie', BM25::normalize('Carie'));
        $this->assertEquals('urgence dentaire', BM25::normalize('Urgence dentaire !!!'));
    }

    public function test_build_index(): void
    {
        $docs = [
            ['id' => 'd1', 'title' => 'Détartrage', 'text' => 'Le détartrage se fait au cabinet.'],
            ['id' => 'd2', 'title' => 'Carie', 'text' => 'Le soin de carie est proposé.'],
        ];

        $index = BM25::buildIndex($docs);

        $this->assertArrayHasKey('tokenized', $index);
        $this->assertArrayHasKey('idf', $index);
        $this->assertEquals(2, count($index['tokenized']));
    }

    public function test_score_returns_positive_for_matching_query(): void
    {
        $docs = [
            ['id' => 'd1', 'title' => 'Détartrage', 'text' => 'Le détartrage se fait au cabinet.'],
            ['id' => 'd2', 'title' => 'Carie', 'text' => 'Le soin de carie est proposé.'],
        ];

        $index = BM25::buildIndex($docs);
        $terms = ['detartrage'];

        $score1 = BM25::score($terms, 0, $index);
        $score2 = BM25::score($terms, 1, $index);

        $this->assertGreaterThan(0, $score1, 'Le doc détartrage doit avoir un score > 0');
        $this->assertEquals(0, $score2, 'Le doc carie doit avoir un score 0');
    }

    public function test_stop_words_are_excluded(): void
    {
        $stopWords = BM25::stopWords();
        $this->assertContains('le', $stopWords);
        $this->assertContains('la', $stopWords);
        $this->assertContains('patient', $stopWords);
    }
}
