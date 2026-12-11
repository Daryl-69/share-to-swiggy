import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sharedLink, youtubeId, isInstagram, parseImage, parseLocation } from '../lib/input.js';

test('finds the link inside the text Android shares', () => {
  assert.equal(sharedLink('Check out this reel! https://www.instagram.com/reel/C9abc123/?igsh=xyz', ''), 'https://www.instagram.com/reel/C9abc123/?igsh=xyz');
  assert.equal(sharedLink('', 'https://youtu.be/dQw4w9WgXcQ'), 'https://youtu.be/dQw4w9WgXcQ');
  assert.equal(sharedLink('no link here', ''), null);
  assert.equal(sharedLink('javascript:alert(1)', 'ftp://x.com/a'), null);
});

test('reads YouTube video ids from watch, Shorts and share links only on YouTube hosts', () => {
  assert.equal(youtubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10'), 'dQw4w9WgXcQ');
  assert.equal(youtubeId('https://youtube.com/shorts/abcDEF12345?feature=share'), 'abcDEF12345');
  assert.equal(youtubeId('https://youtu.be/dQw4w9WgXcQ?si=xyz'), 'dQw4w9WgXcQ');
  assert.equal(youtubeId('https://m.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(youtubeId('https://evil.com/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(youtubeId('https://www.youtube.com/watch?v=short'), null);
  assert.equal(youtubeId(null), null);
});

test('recognises Instagram links', () => {
  assert.equal(isInstagram('https://www.instagram.com/reel/C9abc123/'), true);
  assert.equal(isInstagram('https://instagram.com.evil.net/reel/x'), false);
  assert.equal(isInstagram('https://youtu.be/dQw4w9WgXcQ'), false);
});

test('accepts only image data urls under 5 MB', () => {
  assert.deepEqual(parseImage('data:image/png;base64,iVBORw0KGgo='), { media_type: 'image/png', data: 'iVBORw0KGgo=' });
  assert.deepEqual(parseImage('data:image/jpeg;base64,/9j/4AAQ'), { media_type: 'image/jpeg', data: '/9j/4AAQ' });
  assert.equal(parseImage('data:text/html;base64,PGgxPg=='), null);
  assert.equal(parseImage('data:image/svg+xml;base64,PHN2Zz4='), null);
  assert.equal(parseImage(`data:image/png;base64,${'A'.repeat(7_100_000)}`), null); // ~5.3 MB decoded
  assert.equal(parseImage('not a data url'), null);
});

test('accepts only real coordinates', () => {
  assert.deepEqual(parseLocation('12.97', '77.59'), { lat: 12.97, lng: 77.59 });
  assert.equal(parseLocation(91, 10), null);
  assert.equal(parseLocation(10, -181), null);
  assert.equal(parseLocation('abc', 10), null);
  assert.equal(parseLocation(undefined, undefined), null);
});
