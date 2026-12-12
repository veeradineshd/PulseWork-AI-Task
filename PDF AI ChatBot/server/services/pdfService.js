const pdfParse = require('pdf-parse');

/**
 * Extract text page-by-page from a PDF buffer.
 * Returns { pageCount, pages: [{ pageNumber, text }] }
 */
async function extractPdfPages(buffer) {
  const pages = [];

  const options = {
    pagerender: async (pageData) => {
      const textContent = await pageData.getTextContent();
      let lastY;
      let pageText = '';
      for (const item of textContent.items) {
        if (lastY === item.transform[5] || lastY === undefined) {
          pageText += item.str;
        } else {
          pageText += '\n' + item.str;
        }
        lastY = item.transform[5];
      }
      const cleaned = pageText.replace(/\s+/g, ' ').trim();
      pages.push({
        pageNumber: pages.length + 1,
        text: cleaned,
      });
      return cleaned;
    },
  };

  const data = await pdfParse(buffer, options);

  // Fallback if pagerender produced no pages
  if (pages.length === 0 && data.text) {
    pages.push({
      pageNumber: 1,
      text: data.text.replace(/\s+/g, ' ').trim(),
    });
  }

  return {
    pageCount: data.numpages || pages.length,
    pages: pages.filter((p) => p.text.length > 0),
  };
}

/**
 * Split extracted pages into overlapping text chunks while preserving page numbers.
 */
function chunkPages(pages, { chunkSize = 1000, chunkOverlap = 200 } = {}) {
  const chunks = [];
  let globalIndex = 0;

  for (const page of pages) {
    const text = page.text;
    if (!text) continue;

    let start = 0;
    while (start < text.length) {
      let end = Math.min(start + chunkSize, text.length);

      // Try to break at a sentence or word boundary
      if (end < text.length) {
        const lastPeriod = text.lastIndexOf('. ', end);
        const lastSpace = text.lastIndexOf(' ', end);
        if (lastPeriod > start + chunkSize * 0.6) {
          end = lastPeriod + 1;
        } else if (lastSpace > start + chunkSize * 0.5) {
          end = lastSpace;
        }
      }

      const chunkText = text.slice(start, end).trim();
      if (chunkText.length > 0) {
        chunks.push({
          chunkIndex: globalIndex++,
          pageNumber: page.pageNumber,
          text: chunkText,
        });
      }

      if (end >= text.length) break;
      start = Math.max(end - chunkOverlap, start + 1);
    }
  }

  return chunks;
}

module.exports = { extractPdfPages, chunkPages };
