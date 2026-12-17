import fs from 'fs';

async function main() {
  const res = await fetch("https://actu-direct-pulse.base44.app/assets/index-DH8WjY1Q.js");
  const text = await res.text();

  // Search for Link / to=
  const toMatches = text.match(/to:`([^`]+)`/g) || [];
  console.log("To targets:", Array.from(new Set(toMatches)));

  // Search for path:
  const pathMatches = text.match(/path:`([^`]+)`/g) || [];
  console.log("Path backtick targets:", Array.from(new Set(pathMatches)));

  // Search for App component
  const appIdx = text.indexOf("function App()");
  console.log("App() index:", appIdx);
  if (appIdx !== -1) {
    console.log(text.substring(appIdx, appIdx + 1500));
  }
}

main().catch(console.error);
