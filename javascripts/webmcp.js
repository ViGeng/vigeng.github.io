(() => {
  const modelContext = document.modelContext;
  if (typeof modelContext?.registerTool !== "function") return;

  const siteRoot = new URL("../", document.currentScript.src);

  async function readSiteData(filename, signal) {
    try {
      const response = await fetch(new URL(filename, siteRoot), { signal });
      if (response.ok) return await response.json();
    } catch (error) {
      if (signal?.aborted) throw error;
    }

    return { error: "Could not load " + filename + " from Wei Geng's site." };
  }

  // Accept the bare identifier, DOI: prefix, and modern or legacy resolver URL.
  // Never fetch a URL supplied in a query.
  function normalizeDoi(value) {
    let candidate = String(value ?? "").trim().replace(/^doi:\s*/i, "");
    if (/^https?:\/\/(?:dx\.)?doi\.org\//i.test(candidate)) {
      try {
        candidate = decodeURIComponent(new URL(candidate).pathname.slice(1));
      } catch {
        return null;
      }
    }
    return /^10\.\d{4,9}\/\S+$/i.test(candidate) ? candidate.toLowerCase() : null;
  }

  function tokenize(value) {
    return (value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
      .map((word) => /^(?:offload|offloads|offloaded|offloading)$/.test(word) ? "offload" : word);
  }

  function matchesPublication(paper, terms, doi) {
    if (doi) return normalizeDoi(paper.doi) === doi;
    const words = new Set(tokenize([
      paper.title, ...(paper.authors ?? []), paper.venue, paper.publication_date,
      paper.doi, paper.abstract, paper.summary,
    ].join(" ")));
    return terms.length > 0 && terms.every((term) => words.has(term));
  }

  const tools = [
    {
      name: "get_profile",
      description: "Returns Wei Geng's public name, position, email, affiliations, and homepage.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true },
      execute(_input, { signal } = {}) {
        return readSiteData("profile.json", signal);
      },
    },
    {
      name: "search_publications",
      description: "Searches selected papers on Wei Geng's website and returns citations, links, and available BibTeX or abstracts.",
      inputSchema: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Whole words for topics, authors, venues, or years; or an exact DOI or DOI URL. Leave empty to list the site catalog.",
          },
        },
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      async execute({ query = "" } = {}, { signal } = {}) {
        if (typeof query !== "string") return { error: "The query must be text." };

        const result = await readSiteData("publications.json", signal);
        if (result.error || !query.trim()) return result;

        const doi = normalizeDoi(query);
        const terms = doi ? [] : tokenize(query);
        const publications = result.publications.filter((paper) => matchesPublication(paper, terms, doi));

        return { ...result, publications };
      },
    },
  ];

  const registrations = tools.map(async (tool) => {
    try {
      await modelContext.registerTool(tool);
    } catch (error) {
      console.warn("Could not register the WebMCP tool " + tool.name + ".", error);
    }
  });

  modelContext.waitForToolsUntil?.(Promise.all(registrations));
})();
