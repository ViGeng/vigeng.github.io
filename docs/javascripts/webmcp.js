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
      description: "Finds Wei Geng's papers and returns BibTeX entries, citation details, abstracts or summaries, and links.",
      inputSchema: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Keywords, author names, venue, year, or DOI. Leave empty to list all papers.",
          },
        },
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      async execute({ query = "" } = {}, { signal } = {}) {
        if (typeof query !== "string") return { error: "The query must be text." };

        const result = await readSiteData("publications.json", signal);
        const terms = query.toLowerCase().match(/\S+/g);
        if (result.error || !terms) return result;

        const publications = result.publications.filter((paper) => {
          const searchableText = [
            paper.title, ...paper.authors, paper.venue, paper.publication_date,
            paper.doi, paper.abstract, paper.summary,
          ].join(" ").toLowerCase();
          return terms.every((term) => searchableText.includes(term));
        });

        return { publications };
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
