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
    await prisma.link.deleteMany({ where: { code: 'dup-test' } });
    await prisma.link.create({
        data: { code: 'dup-test', longUrl: 'https://first.example.com', createdBy: 'test' },
    });
    console.log('First insert: OK');
    try {
        await prisma.link.create({
            data: { code: 'dup-test', longUrl: 'https://second.example.com', createdBy: 'test' },
        });
        console.log('ERROR: Duplicate insert succeeded — unique constraint is MISSING!');
        process.exit(1);
    }
    catch (e) {
        if (e.code === 'P2002') {
            console.log('Duplicate insert: REJECTED with P2002 (unique constraint violation) ✅');
            console.log('Proof: @unique on code is enforced at the database level.');
        }
        else {
            throw e;
        }
    }
    await prisma.link.deleteMany({ where: { code: 'dup-test' } });
}
main()
    .catch((e) => { console.error(e); process.exit(1); })
    .finally(async () => { await prisma.$disconnect(); });
//# sourceMappingURL=module-02-unique-proof.js.map