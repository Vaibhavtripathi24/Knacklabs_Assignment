/**
 * Module 03 Regression: URL Validation Security Proof
 * Run with: npx tsx scripts/module-03-validation-proof.ts
 * Requires the server to be running on localhost:3000
 */

const BASE = 'http://localhost:3000/links';

interface TestCase {
  label: string;
  longUrl: string;
  expectStatus: number;
}

const cases: TestCase[] = [
  // Must reject — dangerous schemes
  { label: 'javascript: scheme',                longUrl: 'javascript:alert(1)',                     expectStatus: 400 },
  { label: 'case-insensitive bypass',           longUrl: 'JaVaScRiPt:alert(1)',                     expectStatus: 400 },
  { label: 'whitespace bypass',                 longUrl: ' javascript:alert(1) ',                   expectStatus: 400 },
  { label: 'data: scheme',                      longUrl: 'data:text/html,<svg/onload=alert(1)>',    expectStatus: 400 },
  { label: 'scheme-relative URL',               longUrl: '//evil.example.com',                      expectStatus: 400 },
  { label: 'file: scheme',                      longUrl: 'file:///etc/passwd',                      expectStatus: 400 },
  // Must accept — valid URLs
  { label: 'valid https URL',                   longUrl: 'https://example.com',                     expectStatus: 201 },
  { label: 'valid http URL',                    longUrl: 'http://example.com/path?q=1',             expectStatus: 201 },
];

async function runTests() {
  let passed = 0;
  let failed = 0;

  console.log('\n=== Module 03 URL Validation Regression ===\n');

  for (const tc of cases) {
    const res = await fetch(BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ long_url: tc.longUrl }),
    });

    const ok = res.status === tc.expectStatus;
    const icon = ok ? '✅' : '❌';
    console.log(`${icon} [${res.status}] ${tc.label}`);

    if (!ok) {
      console.log(`   Expected ${tc.expectStatus}, got ${res.status}`);
      console.log(`   Input: ${tc.longUrl}`);
      failed++;
    } else {
      passed++;
    }
  }

  console.log(`\n${passed}/${cases.length} passed`);

  if (failed > 0) {
    console.error(`\n❌ ${failed} test(s) failed — validation is broken!`);
    process.exit(1);
  } else {
    console.log('\n✅ All validation tests passed — security boundary is intact.');
  }
}

runTests().catch((e) => {
  console.error('Could not connect to server. Is it running on port 3000?', e.message);
  process.exit(1);
});
