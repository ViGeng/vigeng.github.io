"""Export the papers in the site navigation as a static JSON catalog."""

import hashlib
import json
import posixpath
import re
from urllib.parse import urljoin

from mkdocs.structure.files import File
from mkdocs.utils.meta import get_data


def on_nav(nav, *, config, files):
    publications = []
    for page in nav.pages:
        if not page.file.src_uri.startswith("papers/"):
            continue

        markdown, citation = get_data(page.file.content_string)
        if not citation.get("citation_title"):
            continue

        paper = {
            "title": citation["citation_title"],
            "authors": citation.get("citation_author", []),
            "url": page.canonical_url,
        }
        for field, source in (
            ("publication_date", "citation_publication_date"),
            ("venue", "citation_conference_title"),
            ("doi", "citation_doi"),
            ("first_page", "citation_firstpage"),
            ("last_page", "citation_lastpage"),
            ("pdf_url", "citation_pdf_url"),
        ):
            if citation.get(source):
                paper[field] = str(citation[source])

        description = re.search(
            r"^## (Abstract|Summary)[ \t]*\n(.*?)(?=^#{1,2} |\Z)",
            markdown,
            re.MULTILINE | re.DOTALL,
        )
        if description:
            paper[description[1].lower()] = description[2].strip()

        bibtex = re.search(
            r"^## BibTeX[ \t]*\n(?:[ \t]*\n)*```bibtex[ \t]*\n(.*?)^```[ \t]*$",
            markdown,
            re.MULTILINE | re.DOTALL,
        )
        if bibtex:
            paper["bibtex"] = bibtex[1]

        attachments = []
        source_dir = posixpath.dirname(page.file.src_uri)
        for label, path in re.findall(r"^\[([^\]\n]+)\]\(([^)\s]+\.pdf)\)", markdown, re.MULTILINE):
            asset = files.get_file_from_path(posixpath.normpath(posixpath.join(source_dir, path)))
            if asset and asset.inclusion.is_included():
                url = urljoin(config.site_url, asset.url)
                if url != paper.get("pdf_url"):
                    attachments.append({"label": label, "url": url})
        if attachments:
            paper["attachments"] = attachments

        publications.append(paper)

    # A content identifier is stable across builds and does not imply the
    # author's publications were updated or checked at build time.
    encoded = json.dumps(publications, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    revision = hashlib.sha256(encoded.encode("utf-8")).hexdigest()
    catalog = json.dumps(
        {
            "schema_version": 1,
            "catalog_scope": "selected_papers_on_personal_site",
            "catalog_revision": f"sha256:{revision}",
            "publications": publications,
        },
        ensure_ascii=False,
        indent=2,
    )
    files.append(File.generated(config, "publications.json", content=catalog + "\n"))
