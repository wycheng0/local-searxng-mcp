#!/usr/bin/env python3
"""
MCP Server for SearXNG Search.

Provides search capabilities through a local SearXNG instance at localhost:18081.
Returns agent-friendly and human-readable formatted text.
"""

from typing import Optional, List
from enum import Enum
import httpx
import json
from pydantic import BaseModel, Field, field_validator, ConfigDict
from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations

mcp = FastMCP("searxng_mcp")

SEARXNG_BASE_URL = "http://localhost:18081"
DEFAULT_TIMEOUT = 30.0


class ResponseFormat(str, Enum):
    """Output format for search results."""

    MARKDOWN = "markdown"
    JSON = "json"


class SearchInput(BaseModel):
    """Input model for SearXNG search operations."""

    model_config = ConfigDict(str_strip_whitespace=True, validate_assignment=True)

    query: str = Field(
        ...,
        description="Search query string (e.g., 'Python async programming', 'climate change news')",
        min_length=1,
        max_length=500,
    )
    engines: Optional[List[str]] = Field(
        default=None,
        description="List of search engines to use (e.g., ['google', 'bing', 'duckduckgo']). None uses default engines.",
    )
    categories: Optional[List[str]] = Field(
        default=None,
        description="Categories to search in (e.g., ['general', 'images', 'news']). None searches all categories.",
    )
    language: Optional[str] = Field(
        default="en",
        description="Language code for search results (e.g., 'en', 'zh', 'ja', 'de')",
    )
    pageno: Optional[int] = Field(
        default=1, description="Page number for pagination (starts at 1)", ge=1, le=100
    )
    max_results: Optional[int] = Field(
        default=10, description="Maximum number of results to return", ge=1, le=50
    )
    response_format: ResponseFormat = Field(
        default=ResponseFormat.MARKDOWN,
        description="Output format: 'markdown' for human-readable or 'json' for machine-readable",
    )

    @field_validator("query")
    @classmethod
    def validate_query(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Query cannot be empty or whitespace only")
        return v.strip()


async def _search_searxng(
    query: str,
    engines: Optional[List[str]] = None,
    categories: Optional[List[str]] = None,
    language: str = "en",
    pageno: int = 1,
) -> dict:
    """
    Make search request to SearXNG instance.

    Args:
        query: Search query string
        engines: List of search engines to use
        categories: Categories to search in
        language: Language code
        pageno: Page number

    Returns:
        dict: Search results from SearXNG
    """
    params = {"q": query, "format": "json", "language": language, "pageno": pageno}

    if engines:
        params["engines"] = ",".join(engines)

    if categories:
        params["categories"] = ",".join(categories)

    async with httpx.AsyncClient(timeout=DEFAULT_TIMEOUT) as client:
        response = await client.get(f"{SEARXNG_BASE_URL}/search", params=params)
        response.raise_for_status()
        return response.json()


def _format_markdown_results(data: dict, query: str, max_results: int) -> str:
    """
    Format search results as human-readable Markdown.

    Args:
        data: Raw search results from SearXNG
        query: Original search query
        max_results: Maximum results to include

    Returns:
        str: Formatted Markdown text
    """
    results = data.get("results", [])
    total = len(results)
    results = results[:max_results]

    lines = [
        f'# Search Results: "{query}"',
        "",
        f"**Showing {len(results)} of {total} results**",
        "",
    ]

    for idx, result in enumerate(results, 1):
        title = result.get("title", "No title")
        url = result.get("url", "")
        snippet = result.get("content", "")
        engine = result.get("engine", "unknown")

        lines.append(f"## {idx}. {title}")
        lines.append(f"**URL**: {url}")
        if snippet:
            lines.append(f"**Snippet**: {snippet}")
        lines.append(f"**Source**: {engine}")
        lines.append("")

    if not results:
        lines.append("No results found for your query.")
        lines.append("")

    suggestions = data.get("suggestions", [])
    if suggestions:
        lines.append("## Search Suggestions")
        for suggestion in suggestions[:5]:
            lines.append(f"- {suggestion}")
        lines.append("")

    answers = data.get("answers", [])
    if answers:
        lines.append("## Quick Answers")
        for answer in answers:
            lines.append(f"- {answer}")
        lines.append("")

    return "\n".join(lines)


def _format_json_results(data: dict, query: str, max_results: int) -> str:
    """
    Format search results as structured JSON.

    Args:
        data: Raw search results from SearXNG
        query: Original search query
        max_results: Maximum results to include

    Returns:
        str: JSON formatted string
    """
    results = data.get("results", [])[:max_results]

    response = {
        "query": query,
        "total_results": len(data.get("results", [])),
        "returned_results": len(results),
        "results": [
            {
                "title": r.get("title", ""),
                "url": r.get("url", ""),
                "snippet": r.get("content", ""),
                "engine": r.get("engine", "unknown"),
                "published_date": r.get("publishedDate"),
                "thumbnail": r.get("thumbnail"),
            }
            for r in results
        ],
        "suggestions": data.get("suggestions", [])[:5],
        "answers": data.get("answers", []),
        "infoboxes": data.get("infoboxes", []),
    }

    return json.dumps(response, indent=2, ensure_ascii=False)


def _handle_search_error(e: Exception) -> str:
    """
    Format error messages for better agent understanding.

    Args:
        e: Exception that occurred

    Returns:
        str: Formatted error message
    """
    if isinstance(e, httpx.HTTPStatusError):
        if e.response.status_code == 429:
            return "Error: Rate limit exceeded. SearXNG is receiving too many requests. Please wait a moment and try again."
        elif e.response.status_code == 403:
            return "Error: Access forbidden. The search engine may have blocked the request."
        elif e.response.status_code == 503:
            return "Error: SearXNG service unavailable. Please check if SearXNG is running at localhost:18081."
        return f"Error: Search failed with HTTP status {e.response.status_code}. Details: {e.response.text[:200]}"
    elif isinstance(e, httpx.TimeoutException):
        return "Error: Search request timed out. The query may be too complex or SearXNG is overloaded."
    elif isinstance(e, httpx.ConnectError):
        return f"Error: Cannot connect to SearXNG at {SEARXNG_BASE_URL}. Please ensure SearXNG is running."
    return f"Error: Unexpected error occurred: {type(e).__name__} - {str(e)}"


@mcp.tool(
    name="searxng_search",
    annotations=ToolAnnotations(
        title="Search the Web via SearXNG",
        readOnlyHint=True,
        destructiveHint=False,
        idempotentHint=False,
        openWorldHint=True,
    ),
)
async def searxng_search(params: SearchInput) -> str:
    """
    Search the web using a local SearXNG instance and return formatted results.

    This tool performs web searches through SearXNG, a privacy-respecting metasearch
    engine. Results are formatted for easy reading by agents and humans alike.

    Args:
        params (SearchInput): Validated search parameters including:
            - query (str): The search query (required)
            - engines (Optional[List[str]]): Specific search engines to use
            - categories (Optional[List[str]]): Search categories to filter
            - language (str): Language code for results (default: "en")
            - pageno (int): Page number for pagination (default: 1)
            - max_results (int): Maximum results to return (default: 10)
            - response_format (ResponseFormat): Output format (default: markdown)

    Returns:
        str: Formatted search results:

        **Markdown format** includes:
        - Result title with numbering
        - URL for each result
        - Content snippet
        - Source search engine
        - Search suggestions (if available)
        - Quick answers (if available)

        **JSON format** includes:
        - Structured result list with title, url, snippet, engine
        - Metadata (total_results, returned_results)
        - Suggestions and answers

    Examples:
        - Simple search: params={"query": "Python async tutorial"}
        - Specific engines: params={"query": "news today", "engines": ["google", "bing"]}
        - News category: params={"query": "AI developments", "categories": ["news"]}
        - Pagination: params={"query": "machine learning", "pageno": 2}
        - JSON output: params={"query": "REST API design", "response_format": "json"}

    Error Handling:
        - Returns descriptive error messages for connection failures
        - Handles rate limiting (429) with guidance to wait
        - Provides timeout feedback for slow queries
        - Includes HTTP error details when available
    """
    try:
        data = await _search_searxng(
            query=params.query,
            engines=params.engines,
            categories=params.categories,
            language=params.language or "en",
            pageno=params.pageno or 1,
        )

        max_results = params.max_results or 10
        if params.response_format == ResponseFormat.MARKDOWN:
            return _format_markdown_results(data, params.query, max_results)
        else:
            return _format_json_results(data, params.query, max_results)

    except Exception as e:
        return _handle_search_error(e)


@mcp.tool(
    name="searxng_get_engines",
    annotations=ToolAnnotations(
        title="List Available Search Engines",
        readOnlyHint=True,
        destructiveHint=False,
        idempotentHint=True,
        openWorldHint=False,
    ),
)
async def searxng_get_engines() -> str:
    """
    Get a list of available search engines and categories from SearXNG.

    This tool queries the SearXNG instance to retrieve all supported search engines
    and categories, useful for understanding available options before searching.

    Returns:
        str: JSON formatted string containing:
            - engines: List of available search engine names
            - categories: List of available search categories

    Example output:
        {
          "engines": ["google", "bing", "duckduckgo", "wikipedia", ...],
          "categories": ["general", "images", "news", "videos", ...]
        }

    Error Handling:
        - Returns error if SearXNG is not running
        - Provides connection failure details
    """
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(f"{SEARXNG_BASE_URL}/engines")
            response.raise_for_status()
            data = response.json()

            engines = sorted([e.get("name", "") for e in data if e.get("name")])
            categories = sorted(
                list(set(cat for e in data for cat in e.get("categories", []) if cat))
            )

            result = {
                "engines": engines,
                "categories": categories,
                "total_engines": len(engines),
                "total_categories": len(categories),
            }

            return json.dumps(result, indent=2)

    except Exception as e:
        return _handle_search_error(e)


if __name__ == "__main__":
    mcp.run()
