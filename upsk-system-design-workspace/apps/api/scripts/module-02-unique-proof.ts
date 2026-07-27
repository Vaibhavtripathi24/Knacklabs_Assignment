import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  // Clean up before test
  await prisma.link.deleteMany({ where: { code: 'dup-test' } });

  // Insert first link
  await prisma.link.create({
    data: { code: 'dup-test', longUrl: 'https://first.example.com', createdBy: 'test' },
  });
  console.log('First insert: OK');

  // Try to insert a duplicate — must fail
  try {
    await prisma.link.create({
      data: { code: 'dup-test', longUrl: 'https://second.example.com', createdBy: 'test' },
    });
    console.log('ERROR: Duplicate insert succeeded — unique constraint is MISSING!');
    process.exit(1);
  } catch (e: any) {
    if (e.code === 'P2002') {
      console.log('Duplicate insert: REJECTED with P2002 (unique constraint violation) ✅');
      console.log('Proof: @unique on code is enforced at the database level.');
    } else {
      throw e;
    }
  }

  // Clean up
  await prisma.link.deleteMany({ where: { code: 'dup-test' } });
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
