<?php
namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use App\RAG\Retriever;
use App\Config;

class RetrieverTest extends TestCase
{
    protected function setUp(): void
    {
        Config::load();
    }

    public function test_get_knowledge_base_returns_array(): void
    {
        $kb = Retriever::getKnowledgeBase();
        $this->assertIsArray($kb);
    }

    public function test_retrieve_with_known_question(): void
    {
        $result = Retriever::retrieve('Quels soins proposez-vous ?');
        $this->assertArrayHasKey('docs', $result);
        $this->assertArrayHasKey('confidence', $result);
        $this->assertNotEmpty($result['docs'], 'Au moins un document devrait être trouvé');
    }

    public function test_retrieve_with_empty_query(): void
    {
        $result = Retriever::retrieve('');
        $this->assertEmpty($result['docs']);
        $this->assertEquals(0, $result['confidence']);
    }
}
