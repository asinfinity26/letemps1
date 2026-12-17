import fs from 'fs';

const data = fs.readFileSync('/extracted_data.js', 'utf8');

// Let's find array of articles, flash news, etc.
console.log("Beginning of data:");
console.log(data.substring(0, 1500));

// Let's find other slices or arrays
console.log("\n--- Searching for other structures ---");
const flashIdx = data.indexOf("flash");
console.log("Flash idx:", flashIdx);

const editionsIdx = data.indexOf("editions") || data.indexOf("edition");
console.log("Edition idx:", editionsIdx);
