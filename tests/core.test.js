'use strict';
const assert = require('assert');
const Core = require('../src/core/social-post-core.js');

async function main() {

  assert.equal(Core.VERSION, Core.SCHEMA_VERSION);
  assert.equal(Core.SCHEMA_VERSION, '1.5.0');
  assert.equal(Core.canonicalize('x', 'https://twitter.com/alice/status/123?s=20&t=abc'), 'https://x.com/alice/status/123');
  assert.equal(Core.canonicalize('threads', 'https://threads.net/@bob/post/Ab_C-9/foo?xmt=track'), 'https://www.threads.com/@bob/post/Ab_C-9');
  assert.equal(Core.canonicalize('x', 'https://evil.example/alice/status/123'), null);

  assert.equal(Core.defaultBuilderId('x'), 'fixupx');
  // All Threads builders are retired → the platform intentionally has no
  // default so transforms fall back to the canonical Threads URL.
  assert.equal(Core.defaultBuilderId('threads'), null);
  assert.equal(Core.normalizeBuilderId('x', 'nitter-net'), 'fixupx');
  assert.equal(Core.normalizeBuilderId('x', 'fixvx'), 'fixvx');
  assert.equal(Core.normalizeBuilderId('threads', 'fixupx'), null);
  assert(Core.BUILTIN_BUILDERS.every((builder) => !builder.retired));
  assert(Core.ALL_BUILTIN_BUILDERS.some((builder) => builder.id === 'nitter-net' && builder.retired));
  assert(Core.ALL_BUILTIN_BUILDERS.some((builder) => builder.id === 'vxthreads' && builder.retired));
  // With no active Threads builder, transformedUrl resolves to null so
  // callers use the canonical Threads link (direct threads URL, no rewrite).
  assert.equal(
    Core.transformedUrl('threads', 'https://www.threads.com/@bob/post/abc', 'vxthreads'),
    null,
  );
  assert.equal(Core.builderById('nitter-net').retired, true);
  assert.equal(Core.builderById('fixupx').capability, 'embed');
  assert.equal(Core.builderById('xcancel').capability, 'reader');
  assert(!Core.compatibleBuilders('x').some((builder) => builder.retired));
  assert.equal(Core.selectBuilder('x', 'nitter-net').id, 'fixupx');
  assert.equal(Core.transformedUrl('x', 'https://x.com/alice/status/123', 'nitter-net'), 'https://fixupx.com/alice/status/123');
  assert.equal(Core.buildUrl(Core.builderById('nitter-net'), 'x', 'https://x.com/alice/status/123'), 'https://nitter.net/alice/status/123');
  // buildUrl() still works for a retired builder when called directly
  // (legacy bookkeeping); transformedUrl respects retirement.
  assert.equal(Core.buildUrl(Core.builderById('vxthreads'), 'threads', 'https://www.threads.com/@bob/post/AbC'), 'https://vxthreads.net/@bob/post/AbC');
  assert.equal(Core.transformedUrl('threads', 'https://www.threads.com/@bob/post/AbC', 'vxthreads'), null);

  const custom = Core.normalizeCustomBuilder({ name: 'Self', id: 'self', platforms: ['x'], type: 'replace-origin', capability: 'reader', baseUrl: 'https://n.example' });
  assert(custom);
  assert.equal(custom.capability, 'reader');
  assert.equal(custom.status, 'custom');
  assert.equal(Core.buildUrl(custom, 'x', 'https://x.com/a/status/9'), 'https://n.example/a/status/9');
  assert.equal(Core.normalizeCustomBuilder({ name: 'Bad', id: 'bad', platforms: ['x'], type: 'replace-origin', baseUrl: 'javascript:alert(1)' }), null);
  assert.equal(Core.normalizeCustomBuilder({ name: 'Cred', id: 'cred', platforms: ['x'], type: 'replace-origin', baseUrl: 'https://u:p@example.com' }), null);
  assert(Core.normalizeCustomBuilder({ name: 'Loop', id: 'loop', platforms: ['x'], type: 'replace-origin', baseUrl: 'http://127.0.0.1:8080' }));

  let incoming = Core.parseIncomingShare({ text: 'Look https://x.com/a/status/9?s=20' });
  assert.equal(incoming.supported, true);
  assert.equal(incoming.canonicalUrl, 'https://x.com/a/status/9');
  incoming = Core.parseIncomingShare({ url: 'https://www.threads.com/share/BBeoEtKFjY/' });
  assert.equal(incoming.supported, true);
  assert.equal(incoming.platform, 'threads');
  assert.equal(incoming.canonicalUrl, null);
  assert.equal(incoming.sharedUrl, 'https://www.threads.com/share/BBeoEtKFjY');
  assert.equal(incoming.shareKind, 'share-alias');
  assert.equal(incoming.needsResolution, true);
  assert.equal(Core.threadsShareAlias('https://threads.net/share/ABC_123/?xmt=1'), 'https://www.threads.com/share/ABC_123');

  incoming = Core.parseIncomingShare({
    url: 'https://www.threads.com/share/BBeoEtKFjY/',
    text: 'Exact post: https://www.threads.com/@bob/post/AbC?xmt=1',
  });
  assert.equal(incoming.supported, true);
  assert.equal(incoming.canonicalUrl, 'https://www.threads.com/@bob/post/AbC');
  assert.equal(incoming.shareKind, 'post');
  assert.equal(incoming.needsResolution, false);

  incoming = Core.parseIncomingShare({ url: 'https://example.com/page' });
  assert.equal(incoming.supported, false);
  assert.equal(incoming.sharedUrl, 'https://example.com/page');

  incoming = Core.parseIncomingShare({
    url: 'https://www.threads.com/@bob/post/AbC?xmt=1',
    text: 'https://www.threads.com/@bob/post/AbC?xmt=1 https://www.threads.com/@bob/post/AbC?xmt=1',
    title: 'https://www.threads.com/@bob/post/AbC?xmt=1',
  });
  assert.equal(incoming.canonicalUrl, 'https://www.threads.com/@bob/post/AbC');
  assert.equal(incoming.text, '');
  assert.equal(incoming.title, '');
  assert.equal(incoming.pipeline.schema, 'social-share-pipeline/v1');
  assert.equal(incoming.pipeline.parser, 'threads-post');
  assert.equal(incoming.pipeline.collection, 'threads');

  incoming = Core.parseIncomingShare({
    text: 'Caption https://www.threads.com/@bob/post/AbC https://www.threads.com/@bob/post/AbC',
  });
  assert.equal(incoming.text, 'Caption');
  assert.equal(incoming.pipeline.stages[0].candidateCount, 1);

  incoming = Core.parseIncomingShare({
    url: 'https://www.threads.com/share/_l6aKbV0p/',
    text: 'https://www.threads.com/share/_l6aKbV0p/ https://www.threads.com/share/_l6aKbV0p/',
  });
  assert.equal(incoming.shareKind, 'share-alias');
  assert.equal(incoming.text, '');
  assert.equal(incoming.pipeline.parser, 'threads-share-alias');

  assert.equal(Core.SHARE_COLLECTIONS.x.parserIds[0], 'x-post');
  assert(Core.SHARE_COLLECTIONS.threads.parserIds.includes('threads-share-alias'));
  assert(Core.SHARE_COLLECTIONS.threads.enricherIds.includes('threads-share-resolver'));
  assert.equal(
    Core.normalizeSharedText(
      'Caption https://www.threads.com/@bob/post/AbC https://www.threads.com/@bob/post/AbC?xmt=1',
      ['https://www.threads.com/@bob/post/AbC'],
    ),
    'Caption',
  );

  const portable = Core.makePortableLinkSettings({ links: { x: { builderId: 'self' }, threads: { builderId: 'vxthreads' } }, builders: { custom: [custom] }, security: { allowInsecureCustomUrls: false } });
  const restored = Core.sanitizePortableLinkSettings(JSON.parse(JSON.stringify(portable)));
  assert(restored);
  assert.equal(restored.links.x.builderId, 'self');
  assert.equal(restored.builders.custom.length, 1);

  const retiredPortable = Core.sanitizePortableLinkSettings({
    schema: 'social-post-tools-links/v1',
    links: { x: { builderId: 'nitter-net' }, threads: { builderId: 'vxthreads' } },
    builders: { custom: [] },
    security: { allowInsecureCustomUrls: false },
  });
  assert.equal(retiredPortable.links.x.builderId, 'fixupx');

  const retiredExport = Core.makePortableLinkSettings({
    links: { x: { builderId: 'nitter-net' }, threads: { builderId: 'fixupx' } },
    builders: { custom: [] },
    security: { allowInsecureCustomUrls: false },
  });
  assert.equal(retiredExport.links.x.builderId, 'fixupx');
  assert.equal(retiredExport.links.threads.builderId, null);

  const filteredExport = Core.makePortableLinkSettings({
    links: { x: { builderId: 'self' }, threads: { builderId: 'vxthreads' } },
    builders: {
      custom: [
        custom,
        { name: 'Bad JS', id: 'bad-js', platforms: ['x'], type: 'replace-origin', baseUrl: 'javascript:alert(1)' },
        { name: 'Remote HTTP', id: 'remote-http', platforms: ['x'], type: 'replace-origin', baseUrl: 'http://example.com' },
      ],
    },
    security: { allowInsecureCustomUrls: false },
  });
  assert.deepEqual(filteredExport.builders.custom.map((builder) => builder.id), ['self']);
  assert.equal(filteredExport.links.x.builderId, 'self');

  const defaults = Core.makePortableLinkSettings({});
  for (const setting of [true, false, 'false', 'true', 1, {}, null]) {
    const input = { ...defaults, security: { allowInsecureCustomUrls: setting } };
    assert.strictEqual(Core.customUrlAllowed(new URL('http://example.org'), setting), setting === true);
    assert.strictEqual(Core.makePortableLinkSettings(input).security.allowInsecureCustomUrls, setting === true);
    assert.deepStrictEqual(Core.sanitizePortableLinkSettings(input), Core.makePortableLinkSettings(input));
  }
  assert.equal(defaults.links.x.builderId, 'fixupx');
  // Threads has no active builder — the portable settings record that with null.
  assert.equal(defaults.links.threads.builderId, null);

  const handoff = Core.makeCaptureHandoffUrl('https://twitter.com/alice/status/123?s=20', { mode: 'smart' });
  assert.equal(handoff, 'https://x.com/alice/status/123#sptCapture=v1&mode=smart');
  const parsedHandoff = Core.parseCaptureHandoff(handoff);
  assert(parsedHandoff);
  assert.equal(parsedHandoff.platform, 'x');
  assert.equal(parsedHandoff.canonicalUrl, 'https://x.com/alice/status/123');
  assert.equal(parsedHandoff.mode, 'smart');
  assert.equal(Core.parseCaptureHandoff('https://evil.example/alice/status/123#sptCapture=v1&mode=smart'), null);
  assert.equal(Core.makeCaptureHandoffUrl('https://x.com/alice/status/123', { mode: 'discussion' }), 'https://x.com/alice/status/123#sptCapture=v1&mode=smart');
  const aliasHandoff = Core.makeCaptureHandoffUrl('https://www.threads.com/share/BBeoEtKFjY/', { mode: 'smart' });
  assert.equal(aliasHandoff, 'https://www.threads.com/share/BBeoEtKFjY#sptCapture=v1&mode=smart');
  const parsedAliasHandoff = Core.parseCaptureHandoff(aliasHandoff);
  assert(parsedAliasHandoff);
  assert.equal(parsedAliasHandoff.platform, 'threads');
  assert.equal(parsedAliasHandoff.canonicalUrl, null);
  assert.equal(parsedAliasHandoff.sourceUrl, 'https://www.threads.com/share/BBeoEtKFjY');
  assert.equal(parsedAliasHandoff.unresolved, true);

  const stableA = Core.stableJsonStringify({ z: 1, a: { y: 2, x: 3 }, list: [{ b: 2, a: 1 }] });
  const stableB = Core.stableJsonStringify({ list: [{ a: 1, b: 2 }], a: { x: 3, y: 2 }, z: 1 });
  assert.equal(stableA, stableB);
  assert.equal(stableA, '{"a":{"x":3,"y":2},"list":[{"a":1,"b":2}],"z":1}');
  assert.equal(await Core.sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');

  console.log('PASS shared core');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
