#!/usr/bin/env python3
"""
End-to-End test for SearXNG search functionality.

Tests the actual search operations against a running SearXNG instance.
"""

import asyncio
import sys
import json
from typing import Dict, Any
import httpx

SEARXNG_URL = "http://localhost:18081"
REQUEST_DELAY = 2.0  # Seconds between requests to avoid rate limiting


class TestResult:
    def __init__(self):
        self.passed = 0
        self.failed = 0
        self.errors = []

    def add_pass(self, test_name: str):
        self.passed += 1
        print(f"✅ PASS: {test_name}")

    def add_fail(self, test_name: str, error: str):
        self.failed += 1
        self.errors.append((test_name, error))
        print(f"❌ FAIL: {test_name}")
        print(f"   Error: {error}")

    def summary(self):
        total = self.passed + self.failed
        print("\n" + "=" * 70)
        print(f"Test Results: {self.passed}/{total} passed")
        print("=" * 70)
        if self.errors:
            print("\nFailed Tests:")
            for name, error in self.errors:
                print(f"  - {name}: {error}")
        return self.failed == 0


async def test_searxng_connection() -> bool:
    """Test 1: Basic connection to SearXNG."""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(SEARXNG_URL)
            return response.status_code == 200
    except Exception as e:
        print(f"Connection error: {e}")
        return False


async def test_basic_search() -> Dict[str, Any]:
    """Test 2: Basic search query."""
    params = {"q": "Python programming", "format": "json"}
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.get(f"{SEARXNG_URL}/search", params=params)
        response.raise_for_status()
        return response.json()


async def test_search_with_engines() -> Dict[str, Any]:
    """Test 3: Search with specific engines."""
    params = {"q": "machine learning", "format": "json", "engines": "google,duckduckgo"}
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.get(f"{SEARXNG_URL}/search", params=params)
        response.raise_for_status()
        return response.json()


async def test_search_with_category() -> Dict[str, Any]:
    """Test 4: Search in specific category."""
    params = {"q": "technology news", "format": "json", "categories": "news"}
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.get(f"{SEARXNG_URL}/search", params=params)
        response.raise_for_status()
        return response.json()


async def test_search_pagination() -> Dict[str, Any]:
    """Test 5: Search pagination."""
    params_page1 = {"q": "artificial intelligence", "format": "json", "pageno": 1}
    params_page2 = {"q": "artificial intelligence", "format": "json", "pageno": 2}

    async with httpx.AsyncClient(timeout=30.0) as client:
        response1 = await client.get(f"{SEARXNG_URL}/search", params=params_page1)
        response1.raise_for_status()
        data1 = response1.json()

        response2 = await client.get(f"{SEARXNG_URL}/search", params=params_page2)
        response2.raise_for_status()
        data2 = response2.json()

        return {"page1": data1, "page2": data2}


async def test_search_language() -> Dict[str, Any]:
    """Test 6: Search in different language."""
    params = {"q": "programming", "format": "json", "language": "zh"}
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.get(f"{SEARXNG_URL}/search", params=params)
        response.raise_for_status()
        return response.json()


async def test_empty_query() -> bool:
    """Test 7: Empty query should return error or empty results."""
    params = {"q": "", "format": "json"}
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(f"{SEARXNG_URL}/search", params=params)
            # Some SearXNG versions might accept empty query
            return response.status_code in [200, 400]
    except httpx.HTTPStatusError:
        return True


async def test_get_engines() -> Any:
    """Test 8: Get available engines."""
    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.get(f"{SEARXNG_URL}/engines")
        response.raise_for_status()
        return response.json()


async def main():
    print("=" * 70)
    print("SearXNG E2E Search Tests")
    print("=" * 70)
    print()

    results = TestResult()

    # Test 1: Connection
    print("Test 1: Testing SearXNG connection...")
    try:
        if await test_searxng_connection():
            results.add_pass("SearXNG Connection")
        else:
            results.add_fail("SearXNG Connection", "Connection failed")
            print("\n❌ SearXNG is not running. Start it with:")
            print(
                "   docker run -d -p 18081:8080 --name searxng searxng/searxng:latest"
            )
            sys.exit(1)
    except Exception as e:
        results.add_fail("SearXNG Connection", str(e))
        sys.exit(1)

    # Test 2: Basic search
    print("\nTest 2: Testing basic search...")
    try:
        data = await test_basic_search()
        if "results" in data and len(data["results"]) > 0:
            results.add_pass("Basic Search")
            print(f"   Found {len(data['results'])} results")
        else:
            results.add_fail("Basic Search", "No results returned")
    except Exception as e:
        results.add_fail("Basic Search", str(e))

    await asyncio.sleep(REQUEST_DELAY)

    # Test 3: Search with engines
    print("\nTest 3: Testing search with specific engines...")
    try:
        data = await test_search_with_engines()
        if "results" in data:
            engines_used = set(r.get("engine") for r in data.get("results", []))
            results.add_pass("Search with Engines")
            print(f"   Engines used: {', '.join(engines_used)}")
        else:
            results.add_fail("Search with Engines", "No results returned")
    except Exception as e:
        results.add_fail("Search with Engines", str(e))

    await asyncio.sleep(REQUEST_DELAY)

    # Test 4: Search with category
    print("\nTest 4: Testing search in news category...")
    try:
        data = await test_search_with_category()
        if "results" in data:
            results.add_pass("Search with Category")
            print(f"   Found {len(data['results'])} news results")
        else:
            results.add_fail("Search with Category", "No results returned")
    except Exception as e:
        results.add_fail("Search with Category", str(e))

    await asyncio.sleep(REQUEST_DELAY)

    # Test 5: Pagination
    print("\nTest 5: Testing pagination...")
    try:
        data = await test_search_pagination()
        page1_count = len(data["page1"].get("results", []))
        page2_count = len(data["page2"].get("results", []))
        if page1_count > 0 and page2_count > 0:
            results.add_pass("Pagination")
            print(f"   Page 1: {page1_count} results, Page 2: {page2_count} results")
        else:
            results.add_fail(
                "Pagination", f"Page 1: {page1_count}, Page 2: {page2_count}"
            )
    except Exception as e:
        results.add_fail("Pagination", str(e))

    await asyncio.sleep(REQUEST_DELAY)

    # Test 6: Language
    print("\nTest 6: Testing search with language parameter...")
    try:
        data = await test_search_language()
        if "results" in data:
            results.add_pass("Search with Language")
            print(f"   Found {len(data['results'])} results with language=zh")
        else:
            results.add_fail("Search with Language", "No results returned")
    except Exception as e:
        results.add_fail("Search with Language", str(e))

    await asyncio.sleep(REQUEST_DELAY)

    # Test 7: Empty query
    print("\nTest 7: Testing empty query handling...")
    try:
        if await test_empty_query():
            results.add_pass("Empty Query Handling")
        else:
            results.add_fail("Empty Query Handling", "Unexpected response")
    except Exception as e:
        results.add_fail("Empty Query Handling", str(e))

    await asyncio.sleep(REQUEST_DELAY)

    # Test 8: Get engines
    print("\nTest 8: Testing get available engines...")
    try:
        data = await test_get_engines()
        if isinstance(data, list) and len(data) > 0:
            engine_names = []
            for e in data:
                if isinstance(e, dict):
                    name = e.get("name")
                    if name:
                        engine_names.append(str(name))
                if len(engine_names) >= 5:
                    break
            results.add_pass("Get Engines")
            print(f"   Available engines (sample): {', '.join(engine_names)}")
        else:
            results.add_fail("Get Engines", "No engines returned")
    except Exception as e:
        results.add_fail("Get Engines", str(e))

    # Summary
    success = results.summary()
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    asyncio.run(main())
