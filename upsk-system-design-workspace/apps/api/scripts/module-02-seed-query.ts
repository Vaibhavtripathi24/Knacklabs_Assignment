import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  // Clean up any existing test record
  await prisma.link.deleteMany({ where: { code: 'test01' } });

  // Insert a test link
  const inserted = await prisma.link.create({
    data: {
      code: 'test01',
      longUrl: 'https://example.com/module-02-test',
      createdBy: 'seed-script',
    },
  });

  console.log('Inserted code:', inserted.code);
  console.log('Inserted longUrl:', inserted.longUrl);

  // Query back by code (this is the hot redirect path)
  const found = await prisma.link.findUnique({
    where: { code: 'test01' },
  });

  console.log('Selected code:', found?.code);
  console.log('Matched longUrl:', found?.longUrl);

  // Clean up
  await prisma.link.deleteMany({ where: { code: 'test01' } });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
