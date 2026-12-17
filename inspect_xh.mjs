import fs from 'fs';

async function main() {
  const res = await fetch("https://actu-direct-pulse.base44.app/assets/index-DH8WjY1Q.js");
  const text = await res.text();

  // Find Xh = ...
  const idx = text.indexOf("Xh=[");
  if (idx !== -1) {
    console.log("Found Xh=[ :");
    console.log(text.substring(idx, idx + 1000));
  } else {
    // search Xh=
    const match = text.match(/([A-Za-z0-9_]+)=\[\{slug:/);
    console.log("Slug array match:", match);
    if (match) {
      const idx2 = text.indexOf(match[0]);
      console.log(text.substring(idx2, idx2 + 1000));
    }
  }

  // Find ag email
  const agMatch = text.match(/ag="([^"]+)"|ag=`([^`]+)`/);
  console.log("Email ag match:", agMatch);
}

main().catch(console.error);
