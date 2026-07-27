/**
 * Module 03 Synthetic Concurrency Reproduction Script
 * Fires 10 simultaneous GET requests at a single short link
 */

const SHORT_CODE = 'code001';
const CONCURRENCY = 10;
const BASE_URL = `http://localhost:3000/${SHORT_CODE}`;

async function main() {
  console.log(`Firing ${CONCURRENCY} concurrent requests at ${BASE_URL}...`);

  const requests = Array.from({ length: CONCURRENCY }, () =>
    fetch(BASE_URL, { redirect: 'manual' }).then((res) => res.status),
  );

  const results = await Promise.all(requests);
  const redirects = results.filter((s) => s === 301 || s === 302);
  const errors = results.filter((s) => s === 500);

  console.log(`Results: ${redirects.length} redirects (302), ${errors.length} errors (500)`);

  if (errors.length > 0) {
    console.log('\n❌ BUG REPRODUCED: 500 errors returned under concurrent load!');
    process.exit(1);
  } else {
    console.log('\n✅ No errors detected this run.');
  }
}

main().catch(console.error);
