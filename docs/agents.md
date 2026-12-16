---
description: "Read-only access to Wei Geng's profile and selected publications for agents and programs."
---

# For agents

Use the static files directly if your agent does not run in a WebMCP-enabled browser. No sign-in or JavaScript is needed to fetch them.

| File | What it contains |
| --- | --- |
| [`llms.txt`](llms.txt) | An index of public pages and machine-readable resources. |
| [`profile.json`](profile.json) | Public profile and affiliations, as Schema.org JSON-LD. |
| [`publications.json`](publications.json) | The same selected papers listed under [Publications](papers/index.md), with abstracts or summaries, citation details, and links where available. This is not a complete bibliography. |

The publication catalog is generated from the site's paper pages when the site is built. Its `catalog_revision` changes when the exported records change; it is not a last-reviewed date. For a citation, use an entry's `url` or `doi`, and its `bibtex` when available. `pdf_url` and `attachments` link to the public files.

## Browser WebMCP

In a [WebMCP-enabled browser](https://developer.chrome.com/docs/ai/webmcp), the site registers two read-only tools. This is browser WebMCP, not a remote MCP URL.

- `get_profile({})` returns the public profile.
- `search_publications({})` lists the complete site catalog. Search by whole words, e.g. `"KUT"` or `"offloading 2026"`, or use an exact DOI, e.g. `"https://doi.org/10.1145/3789240.3828740"`.

For conference and journal ranking lookups, see the separate [Venue Rank](https://wgeng.site/venue-rank/) project.
