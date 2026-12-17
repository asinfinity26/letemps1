import fs from 'fs';

async function main() {
  const res = await fetch("https://actu-direct-pulse.base44.app/assets/index-DH8WjY1Q.js");
  const text = await res.text();

  // Find all React router route definitions
  const routeTags = text.match(/<Route\s+[^>]+>/g) || [];
  console.log("Route tags:", routeTags);

  // Search for path="..."
  const paths = text.match(/path:\s*["'][^"']+["']/g) || text.match(/path="([^"]+)"/g) || [];
  console.log("Paths found:", Array.from(new Set(paths)));

  // Search for "pages" or component definitions
  const pageMatch = text.match(/function\s+([A-Za-z0-9_]+Page|[A-Za-z0-9_]+View)\b/g);
  console.log("Page functions:", pageMatch);
}

main().catch(console.error);
