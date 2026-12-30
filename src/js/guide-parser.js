// Loaded as a classic script in both browser workers and extension pages.
globalThis.SafeGuard ||= {};
SafeGuard.guideParser = (() => {
  "use strict";

  function extractUrlsFromMarkdown(markdown) {
    const urlRegex = /https?:\/\/[^\s)>]+/g;
    return markdown.match(urlRegex) || [];
  }

  function extractStarredUrlsFromMarkdown(markdown) {
    const starredUrls = [];

    for (const line of markdown.split("\n")) {
      if (!line.includes("⭐")) continue;

      const descriptionSeparator = line.search(/\s+-\s+/);
      const resourceGroup =
        descriptionSeparator === -1
          ? null
          : line.slice(0, descriptionSeparator);
      const sections = resourceGroup
        ? [resourceGroup]
        : line.match(/\*\*.*?\*\*/g) || [];
      for (const section of sections) {
        const links = section.matchAll(/\[[^\]]+\]\((https?:\/\/[^)\s]+)\)/g);
        for (const match of links) {
          starredUrls.push(match[1]);
        }
      }
    }

    return starredUrls;
  }

  // Mirrors the VitePress slugs that fmhy.net uses for heading IDs. The site
  // also drops decorative symbols such as ► and ▷.
  function headingAnchor(heading) {
    return heading
      .replace(/<[^>]+>/g, "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/g, "-")
      .replace(/[^\p{L}\p{M}\p{N}-]/gu, "")
      .replace(/-{2,}/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/^(\d)/, "_$1")
      .toLowerCase();
  }

  function extractFmhyResourceMap(markdown, guideUrl) {
    const resourceMap = {};
    const usedAnchors = new Set();
    let sectionUrl = guideUrl;

    for (const line of markdown.split("\n")) {
      // FMHY guides use "# ►" for main sections and "## ▷" for subsections.
      const heading = line.match(/^#{1,3}\s+(.+?)\s*$/);
      if (heading) {
        const baseAnchor = headingAnchor(heading[1]);
        let anchor = baseAnchor;
        // Repeated headings on a page are numbered: streaming, streaming-1, ...
        for (let i = 1; anchor && usedAnchors.has(anchor); i++) {
          anchor = `${baseAnchor}-${i}`;
        }
        usedAnchors.add(anchor);
        sectionUrl = anchor ? `${guideUrl}#${anchor}` : guideUrl;
      }

      for (const match of line.matchAll(
        /\[[^\]]+\]\((https?:\/\/[^)\s]+)\)/g,
      )) {
        resourceMap[match[1]] = sectionUrl;
      }
      for (const match of line.matchAll(/<(https?:\/\/[^>\s]+)>/g)) {
        resourceMap[match[1]] = sectionUrl;
      }
    }

    return resourceMap;
  }

  return {
    extractUrlsFromMarkdown,
    extractStarredUrlsFromMarkdown,
    extractFmhyResourceMap,
  };
})();
