import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('declares a doctype and English language', () => {
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /<html lang="en">/);
});

test('declares UTF-8 and a mobile viewport', () => {
  assert.match(html, /<meta charset="utf-8">/i);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
});

test('has the title Hello, world!', () => {
  assert.match(html, /<title>Hello, world!<\/title>/);
});

test('has exactly one h1, reading Hello, world!', () => {
  const headings = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi);
  assert.deepEqual(headings, ['<h1>Hello, world!</h1>']);
});

test('supports light and dark color schemes', () => {
  assert.match(html, /color-scheme:\s*light dark/);
});

test('sets a content security policy that blocks everything but inline styles', () => {
  const policy =
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'">';
  const live = html.replace(/<!--[\s\S]*?-->/g, '');
  assert.ok(live.includes(policy), 'policy meta tag is missing or different');
  assert.ok(live.indexOf(policy) < live.indexOf('<style'), 'policy must come before <style>');
});

test('loads nothing from outside itself', () => {
  assert.doesNotMatch(
    html,
    /src\s*=|srcset\s*=|<link|<iframe|<object|<embed|@import|url\(|https?:|=\s*["']?\/\/|http-equiv\s*=\s*["']?refresh/i,
  );
});

test('contains no script', () => {
  assert.doesNotMatch(html, /<script|[\s/]on\w+\s*=|javascript:/i);
});
