/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyResisteVideo,
  extractChannelIdFromHtml,
  extractYouTubeVideoId,
  isSafeEditionPdfUrl,
  mergeEmissionVideos,
  parseYouTubeAtomFeed,
  type EmissionVideoItem
} from './youtubeResiste';

test('extractYouTubeVideoId extracts 11-char IDs from all YouTube URL formats and rejects unsafe URLs', () => {
  assert.equal(extractYouTubeVideoId('karKxQnHIR0'), 'karKxQnHIR0');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=karKxQnHIR0&t=42s'), 'karKxQnHIR0');
  assert.equal(extractYouTubeVideoId('https://youtu.be/tpwT_YQTQEk?si=abc'), 'tpwT_YQTQEk');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/shorts/q0Fcf5qbdjM'), 'q0Fcf5qbdjM');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/embed/andLetAlUnQ'), 'andLetAlUnQ');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/live/sV_qEwxl7AM'), 'sV_qEwxl7AM');
  assert.equal(extractYouTubeVideoId('https://evil.example.com/watch?v=karKxQnHIR0'), '');
  assert.equal(extractYouTubeVideoId('javascript:alert(1)'), '');
});

test('isSafeEditionPdfUrl allows empty or https URLs and rejects javascript/http/data schemes', () => {
  assert.equal(isSafeEditionPdfUrl(''), true);
  assert.equal(isSafeEditionPdfUrl(undefined), true);
  assert.equal(isSafeEditionPdfUrl('https://drive.google.com/file/d/123456/view'), true);
  assert.equal(isSafeEditionPdfUrl('https://letemps.ci/editions/6560.pdf'), true);
  assert.equal(isSafeEditionPdfUrl('http://insecure.example.com/file.pdf'), false);
  assert.equal(isSafeEditionPdfUrl('javascript:alert(1)'), false);
  assert.equal(isSafeEditionPdfUrl('data:application/pdf;base64,JVBERi0='), false);
});

test('classifyResisteVideo maps RESISTE titles to official shows', () => {
  assert.equal(classifyResisteVideo("C'MON CRUSH : SHANE BABA avec Soraya").rubricKey, 'cmon-crush');
  assert.equal(classifyResisteVideo('TRANCHES DE VIES : Mme Kipré Kamé').rubricKey, 'tranche-de-vie');
  assert.equal(classifyResisteVideo("LE TEMPS DE L'EMPLOI - Offres de la semaine").rubricKey, 'temps-emploi');
  assert.equal(classifyResisteVideo('LE GRAND MOMENT : Interview exclusive').rubricKey, 'grand-format');
});

test('extractChannelIdFromHtml finds UC channel IDs from YouTube HTML markers', () => {
  assert.equal(
    extractChannelIdFromHtml('<link rel="alternate" href="https://www.youtube.com/feeds/videos.xml?channel_id=UC1234567890abcdefghijkl">'),
    'UC1234567890abcdefghijkl'
  );
  assert.equal(
    extractChannelIdFromHtml('{"externalId":"UCabcdefghij123456789012"}'),
    'UCabcdefghij123456789012'
  );
  assert.equal(extractChannelIdFromHtml('<html>no channel id</html>'), null);
});

test('parseYouTubeAtomFeed parses YouTube RSS XML entries cleanly', () => {
  const sampleXml = `<?xml version="1.0" encoding="UTF-8"?>
  <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/">
    <entry>
      <yt:videoId>AbCdEf12345</yt:videoId>
      <title>LE GRAND MOMENT : Patrice Kouté &amp; l&apos;actualité</title>
      <published>2026-12-17T18:00:00+00:00</published>
      <media:group>
        <media:thumbnail url="https://i1.ytimg.com/vi/AbCdEf12345/hqdefault.jpg" />
        <media:description>Entretien exclusif sur la chaîne RESISTE.</media:description>
        <media:community>
          <media:statistics views="12450" />
        </media:community>
      </media:group>
    </entry>
    <entry>
      <yt:videoId>XyZ98765432</yt:videoId>
      <title>TRANCHES DE VIE : Témoignage exclusif</title>
      <published>2026-12-16T12:00:00+00:00</published>
      <media:group>
        <media:description>Récit bouleversant.</media:description>
      </media:group>
    </entry>
  </feed>`;

  const videos = parseYouTubeAtomFeed(sampleXml);
  assert.equal(videos.length, 2);
  assert.equal(videos[0].videoId, 'AbCdEf12345');
  assert.equal(videos[0].title, "LE GRAND MOMENT : Patrice Kouté & l'actualité");
  assert.equal(videos[0].rubricKey, 'grand-format');
  assert.equal(videos[0].views, 12450);
  assert.equal(videos[0].source, 'youtube_rss');
  assert.equal(videos[1].rubricKey, 'tranche-de-vie');
  assert.equal(videos[1].thumbnail, 'https://img.youtube.com/vi/XyZ98765432/hqdefault.jpg');
});

test('mergeEmissionVideos deduplicates by videoId favoring manual over RSS over seed and sorts newest-first', () => {
  const manual: EmissionVideoItem[] = [
    {
      id: 'man_1',
      videoId: 'AbCdEf12345',
      show: 'Le Grand Moment',
      rubricKey: 'grand-format',
      title: 'Titre édité par la rédaction',
      duration: '42:00',
      guest: 'Invité officiel',
      date: '18 décembre 2026',
      publishedAt: '2026-12-18T10:00:00Z',
      views: 5000,
      description: 'Description éditoriale',
      thumbnail: 'https://img.youtube.com/vi/AbCdEf12345/hqdefault.jpg',
      source: 'manual'
    }
  ];
  const rss: EmissionVideoItem[] = [
    {
      id: 'yt_AbCdEf12345',
      videoId: 'AbCdEf12345',
      show: 'Le Grand Moment',
      rubricKey: 'grand-format',
      title: 'Titre RSS brut',
      duration: 'YouTube RESISTE',
      guest: '',
      date: '18 décembre 2026',
      publishedAt: '2026-12-18T09:00:00Z',
      views: 4900,
      description: 'RSS',
      thumbnail: 'https://img.youtube.com/vi/AbCdEf12345/hqdefault.jpg',
      source: 'youtube_rss'
    },
    {
      id: 'yt_NewVideo123',
      videoId: 'NewVideo123',
      show: "C'mon Crush",
      rubricKey: 'cmon-crush',
      title: "C'MON CRUSH : Dernier numéro",
      duration: 'YouTube RESISTE',
      guest: '',
      date: '18 décembre 2026',
      publishedAt: '2026-12-18T15:00:00Z',
      views: 8100,
      description: 'Nouvelle vidéo',
      thumbnail: 'https://img.youtube.com/vi/NewVideo123/hqdefault.jpg',
      source: 'youtube_rss'
    }
  ];
  const seed: EmissionVideoItem[] = [
    {
      id: 'gf-1',
      videoId: 'karKxQnHIR0',
      show: 'Le Grand Moment',
      rubricKey: 'grand-format',
      title: 'Ancienne vidéo',
      duration: '48:12',
      guest: 'Dr Christophe Kouamé',
      date: '21 octobre 2026',
      publishedAt: '2026-10-21T12:00:00Z',
      views: 14200,
      description: 'Archive',
      thumbnail: 'https://img.youtube.com/vi/karKxQnHIR0/hqdefault.jpg',
      source: 'seed'
    }
  ];

  const merged = mergeEmissionVideos(manual, rss, seed);
  assert.equal(merged.length, 3);
  assert.equal(merged[0].videoId, 'NewVideo123');
  assert.equal(merged[1].videoId, 'AbCdEf12345');
  assert.equal(merged[1].title, 'Titre édité par la rédaction');
  assert.equal(merged[2].videoId, 'karKxQnHIR0');
});
