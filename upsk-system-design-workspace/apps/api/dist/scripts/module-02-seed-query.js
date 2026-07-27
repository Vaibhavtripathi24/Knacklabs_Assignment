"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const client_1 = require("@prisma/client");
const adapter_pg_1 = require("@prisma/adapter-pg");
const adapter = new adapter_pg_1.PrismaPg({
    connectionString: process.env.DATABASE_URL,
});
const prisma = new client_1.PrismaClient({ adapter });
async function main() {
    await prisma.link.deleteMany({ where: { code: 'test01' } });
    const inserted = await prisma.link.create({
        data: {
            code: 'test01',
            longUrl: 'https://example.com/module-02-test',
            createdBy: 'seed-script',
        },
    });
    console.log('Inserted code:', inserted.code);
    console.log('Inserted longUrl:', inserted.longUrl);
    const found = await prisma.link.findUnique({
        where: { code: 'test01' },
    });
    console.log('Selected code:', found?.code);
    console.log('Matched longUrl:', found?.longUrl);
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
//# sourceMappingURL=module-02-seed-query.js.map