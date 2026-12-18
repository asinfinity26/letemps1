/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectRubricFromText,
  escapeHtml,
  formatFacebookTextToHtml,
  isFacebookHost,
  isSafeMediaUrl,
  normalizeFacebookUnicode,
  parseFacebookPostContent,
  parseRssOrJsonFeed,
  validatePublicHttpsUrl
} from './facebookParser';

test('normalizeFacebookUnicode converts Mathematical Bold Facebook text to standard Latin', () => {
  assert.equal(normalizeFacebookUnicode('𝐅𝐋𝐀𝐒𝐇 𝐈𝐍𝐅𝐎 : 𝟐𝟎𝟐𝟔'), 'FLASH INFO : 2026');
  assert.equal(normalizeFacebookUnicode('𝗙𝗔𝗜𝗧𝗦 𝗗𝗜𝗩𝗘𝗥𝗦 — 𝗖𝗼𝗰𝗼𝗱𝘆'), 'FAITS DIVERS — Cocody');
});

test('detectRubricFromText maps Facebook headings to official Le Temps rubrics', () => {
  assert.equal(detectRubricFromText('𝐅𝐋𝐀𝐒𝐇 𝐈𝐍𝐅𝐎 | Dissolution du CEPICI'), 'Flash info');
  assert.equal(detectRubricFromText('𝐅𝐀𝐈𝐓𝐒 𝐃𝐈𝐕𝐄𝐑𝐒 : Un incendie ravage un restaurant à Cocody'), 'Faits divers');
  assert.equal(detectRubricFromText('SPORT : Les Éléphants préparent la qualification'), 'Sport');
  assert.equal(detectRubricFromText('ÉCONOMIE : Hausse des exportations de cacao en Côte d’Ivoire'), 'Économie');
  assert.equal(detectRubricFromText('Un communiqué officiel du Conseil des ministres'), 'Actualité');
});

test('parseFacebookPostContent cleans prefix, builds excerpt, and escapes HTML against XSS', () => {
  const maliciousPost = `𝐅𝐋𝐀𝐒𝐇 𝐈𝐍𝐅𝐎 : <script>alert("xss")</script> Décision majeure à Abidjan\n\nLe gouvernement a présenté <img src=x onerror=alert(1)> les nouvelles mesures.\n\n#LeTemps #Abidjan`;
  const parsed = parseFacebookPostContent(maliciousPost);

  assert.equal(parsed.category, 'Flash info');
  assert.ok(!parsed.title.startsWith('FLASH INFO'));
  assert.ok(!parsed.contentHtml.includes('<script>'));
  assert.ok(!parsed.contentHtml.includes('<img '));
  assert.ok(parsed.contentHtml.includes('&lt;script&gt;'));
  assert.ok(!parsed.contentHtml.includes('#LeTemps'));
});

test('escapeHtml and formatFacebookTextToHtml produce clean escaped paragraphs', () => {
  assert.equal(escapeHtml(`A & B < "C" 'D'`), 'A &amp; B &lt; &quot;C&quot; &#39;D&#39;');
  assert.equal(
    formatFacebookTextToHtml('Paragraphe un.\n\nParagraphe deux.'),
    '<p>Paragraphe un.</p><p>Paragraphe deux.</p>'
  );
});

test('validatePublicHttpsUrl blocks non-HTTPS, credentials, localhost, and private/metadata IPs', () => {
  assert.equal(validatePublicHttpsUrl('https://www.facebook.com/letempsci').valid, true);
  assert.equal(validatePublicHttpsUrl('https://rss.app/feeds/abc123.xml').valid, true);

  assert.equal(validatePublicHttpsUrl('http://www.facebook.com/letempsci').valid, false);
  assert.equal(validatePublicHttpsUrl('javascript:alert(1)').valid, false);
  assert.equal(validatePublicHttpsUrl('https://localhost:3000/api').valid, false);
  assert.equal(validatePublicHttpsUrl('https://127.0.0.1/feed.xml').valid, false);
  assert.equal(validatePublicHttpsUrl('https://169.254.169.254/latest/meta-data/').valid, false);
  assert.equal(validatePublicHttpsUrl('https://10.0.0.5/internal').valid, false);
  assert.equal(validatePublicHttpsUrl('https://192.168.1.10/rss').valid, false);
  assert.equal(validatePublicHttpsUrl('https://172.16.0.2/rss').valid, false);
  assert.equal(validatePublicHttpsUrl('https://[::1]/rss').valid, false);
  assert.equal(validatePublicHttpsUrl('https://user:pass@example.com/feed').valid, false);
  assert.equal(validatePublicHttpsUrl('https://metadata.google.internal/').valid, false);
});

test('isFacebookHost and isSafeMediaUrl enforce strict allowlists', () => {
  assert.equal(isFacebookHost('https://www.facebook.com/letemps/posts/123'), true);
  assert.equal(isFacebookHost('https://fb.watch/xyz/'), true);
  assert.equal(isFacebookHost('https://evilfacebook.com/posts/123'), false);

  assert.equal(isSafeMediaUrl('/assets/aistudio/1_f1f4cdb2.jpg'), true);
  assert.equal(isSafeMediaUrl('/assets/../etc/passwd'), false);
  assert.equal(isSafeMediaUrl('https://scontent.xx.fbcdn.net/photo.jpg'), true);
  assert.equal(isSafeMediaUrl('https://127.0.0.1/secret.jpg'), false);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
});

test('parseRssOrJsonFeed parses RSS XML and JSON Feed with multiple photos', () => {
  const sampleRss = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
      <channel>
        <item>
          <guid>fb-post-42</guid>
          <title>𝐅𝐋𝐀𝐒𝐇 𝐈𝐍𝐅𝐎 : Inauguration du nouveau pont</title>
          <link>https://www.facebook.com/letemps/posts/42</link>
          <pubDate>Thu, 17 Dec 2026 10:00:00 GMT</pubDate>
          <media:content url="https://cdn.example.com/photo1.jpg" medium="image" />
          <description><![CDATA[<p>Le pont a été inauguré ce matin.</p><img src="https://cdn.example.com/photo2.jpg" />]]></description>
        </item>
      </channel>
    </rss>`;

  const rssPosts = parseRssOrJsonFeed(sampleRss, 'application/xml');
  assert.equal(rssPosts.length, 1);
  assert.equal(rssPosts[0].externalId, 'fb-post-42');
  assert.equal(rssPosts[0].sourceUrl, 'https://www.facebook.com/letemps/posts/42');
  assert.deepEqual(rssPosts[0].photoUrls, [
    'https://cdn.example.com/photo1.jpg',
    'https://cdn.example.com/photo2.jpg'
  ]);

  const sampleJson = JSON.stringify({
    version: 'https://jsonfeed.org/version/1.1',
    items: [
      {
        id: 'fb-json-99',
        url: 'https://www.facebook.com/letemps/posts/99',
        content_text: 'SPORT : Victoire éclatante à Abidjan',
        image: 'https://cdn.example.com/cover.jpg',
        attachments: [
          { url: 'https://cdn.example.com/gallery1.jpg', mime_type: 'image/jpeg' },
          { url: 'https://127.0.0.1/blocked.jpg', mime_type: 'image/jpeg' }
        ]
      }
    ]
  });

  const jsonPosts = parseRssOrJsonFeed(sampleJson, 'application/json');
  assert.equal(jsonPosts.length, 1);
  assert.deepEqual(jsonPosts[0].photoUrls, [
    'https://cdn.example.com/cover.jpg',
    'https://cdn.example.com/gallery1.jpg'
  ]);
});
