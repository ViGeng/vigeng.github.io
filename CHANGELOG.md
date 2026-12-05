# Changelog

## 2026-12-05 11:55 CET | Read-only WebMCP tools

The plan was to let visiting agents look up the public profile and publications from the static website. The site now provides `get_profile`, `search_publications`, and `llms.txt`. MkDocs generates the publication catalog from the existing paper pages.

The strict MkDocs build passed. A local Chrome 158 test called both tools and checked full, filtered, and empty publication results. Chrome also loaded the test page with WebMCP disabled.

## 2026-12-05 12:07 CET | BibTeX in publication results

The plan was to make papers easy to cite from the search results. The publication catalog now includes the BibTeX entry from each paper page, and `search_publications` returns it with the existing citation details.
