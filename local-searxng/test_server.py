#!/usr/bin/env python3
"""
Test script for SearXNG MCP Server.

This script tests the core functionality without running the full MCP server.
"""

import asyncio
import sys
from server import _search_searxng, _format_markdown_results, _format_json_results


async def test_connection():
    """Test connection to SearXNG."""
    print("🔍 Testing connection to SearXNG at localhost:18081...")
    try:
        import httpx

        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get("http://localhost:18081")
            print(f"✅ SearXNG is running (status: {response.status_code})")
            return True
    except Exception as e:
        print(f"❌ Cannot connect to SearXNG: {e}")
        print("\n💡 To start SearXNG with Docker:")
        print("   docker run -d -p 18081:8080 --name searxng searxng/searxng:latest")
        return False


async def test_search():
    """Test basic search functionality."""
    print("\n🔍 Testing search functionality...")
    try:
        data = await _search_searxng("Python programming")
        print(f"✅ Search successful! Found {len(data.get('results', []))} results")

        # Test markdown formatting
        markdown = _format_markdown_results(data, "Python programming", 5)
        print("\n📄 Markdown output preview:")
        print("-" * 50)
        print(markdown[:500] + "..." if len(markdown) > 500 else markdown)

        # Test JSON formatting
        json_output = _format_json_results(data, "Python programming", 5)
        print("\n📦 JSON output preview:")
        print("-" * 50)
        print(json_output[:500] + "..." if len(json_output) > 500 else json_output)

        return True
    except Exception as e:
        print(f"❌ Search failed: {e}")
        return False


async def main():
    """Run all tests."""
    print("=" * 60)
    print("SearXNG MCP Server Test Suite")
    print("=" * 60)

    connection_ok = await test_connection()
    if not connection_ok:
        sys.exit(1)

    search_ok = await test_search()
    if not search_ok:
        sys.exit(1)

    print("\n" + "=" * 60)
    print("✅ All tests passed!")
    print("=" * 60)
    print("\n🚀 Ready to use the MCP server:")
    print("   python server.py")
    print("\n📖 See README.md for usage instructions")


if __name__ == "__main__":
    asyncio.run(main())
