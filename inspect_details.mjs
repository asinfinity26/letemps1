import fs from 'fs';

async function main() {
  const res = await fetch("https://actu-direct-pulse.base44.app/assets/index-DH8WjY1Q.js");
  const text = await res.text();

  // Find all objects with id: `a...` or id: `...`
  const articleMatches = text.match(/\{id:`[a-z0-9_-]+`,title:`[^`]+`[^}]+\}/g);
  console.log("Article matches count:", articleMatches?.length);

  // Let's print each article match
  if (articleMatches) {
    articleMatches.forEach((a, i) => console.log(`Article #${i+1}:`, a.substring(0, 180)));
  }

  // Let's find pages or views
  const viewMatches = text.match(/(currentPage|view|activeTab|page|tab)\s*===\s*["'`][^"'`]+["'`]/g);
  console.log("Page conditions:", Array.from(new Set(viewMatches)));

  // Let's look for functions rendering pages
  const titles = text.match(/<h[1-3][^>]*>[^<]+<\/h[1-3]>/g);
  console.log("Headings found in JSX:", Array.from(new Set(titles)).slice(0, 20));
}

main().catch(console.error);
