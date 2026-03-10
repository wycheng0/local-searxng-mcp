#!/bin/bash
# Run all E2E tests with proper delays

set -e

echo "======================================"
echo "Running SearXNG MCP E2E Tests"
echo "======================================"
echo ""

echo "Note: Tests include 2-second delays between requests to avoid rate limiting"
echo ""

# Check if SearXNG is running
echo "Checking SearXNG connection..."
if curl -s http://localhost:18081 > /dev/null 2>&1; then
    echo "✅ SearXNG is running"
else
    echo "❌ SearXNG is not running"
    echo ""
    echo "Start SearXNG with:"
    echo "  docker run -d -p 18081:8080 --name searxng searxng/searxng:latest"
    echo ""
    exit 1
fi

echo ""
echo "======================================"
echo "Test 1: SearXNG Search E2E Tests"
echo "======================================"
python test_e2e_search.py
TEST1_EXIT=$?

echo ""
echo "======================================"
echo "Test 2: MCP Server E2E Tests"
echo "======================================"
python test_e2e_mcp.py
TEST2_EXIT=$?

echo ""
echo "======================================"
echo "All E2E Tests Complete"
echo "======================================"

if [ $TEST1_EXIT -eq 0 ] && [ $TEST2_EXIT -eq 0 ]; then
    echo "✅ All tests passed!"
    exit 0
else
    echo "❌ Some tests failed"
    exit 1
fi
