<?php
namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use App\RAG\Chunker;

class ChunkerTest extends TestCase
{
    public function test_short_document_returns_single_chunk(): void
    {
        $doc = ['id' => 'd1', 'title' => 'T', 'text' => 'Court'];
        $chunks = Chunker::chunk($doc);
        $this->assertCount(1, $chunks);
    }

    public function test_long_document_is_chunked(): void
    {
        $doc = ['id' => 'd2', 'title' => 'T', 'text' => str_repeat('mot ', 500)];
        $chunks = Chunker::chunk($doc, 100);
        $this->assertGreaterThan(1, count($chunks));
    }
}
