import fs from 'fs';

async function main() {
  const res = await fetch("https://actu-direct-pulse.base44.app/assets/index-CXIWe-av.css");
  const css = await res.text();

  const brandMatches = css.match(/brand-[a-z]+[^;\}]+/g) || [];
  console.log("Brand styles:", Array.from(new Set(brandMatches)));

  // Check root variables
  const rootMatch = css.match(/:root\s*\{[^}]+\}/g);
  console.log("Root vars:", rootMatch);
}

main().catch(console.error);
