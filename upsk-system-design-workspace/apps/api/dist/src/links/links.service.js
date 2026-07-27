"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LinksService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const prisma_service_1 = require("../prisma/prisma.service");
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
function generateCode(length = 7) {
    const bytes = (0, crypto_1.randomBytes)(length);
    return Array.from(bytes)
        .map((b) => CHARS[b % CHARS.length])
        .join('');
}
let LinksService = class LinksService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(dto, baseUrl) {
        let code;
        let attempts = 0;
        while (attempts < 5) {
            code = generateCode();
            try {
                const link = await this.prisma.link.create({
                    data: {
                        code,
                        longUrl: dto.long_url,
                        createdBy: 'anonymous',
                        expiresAt: dto.expires_at ? new Date(dto.expires_at) : null,
                        tags: dto.tags ?? [],
                    },
                });
                return {
                    id: link.id,
                    code: link.code,
                    short_url: `${baseUrl}/r/${link.code}`,
                    long_url: link.longUrl,
                    created_at: link.createdAt,
                };
            }
            catch (err) {
                if (err?.code === 'P2002') {
                    attempts++;
                    continue;
                }
                throw err;
            }
        }
        throw new common_1.ConflictException('Could not generate a unique code. Try again.');
    }
    async findAll(page = 1, limit = 20) {
        const skip = (page - 1) * limit;
        const [items, total] = await this.prisma.$transaction([
            this.prisma.link.findMany({
                where: { createdBy: 'anonymous' },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
                select: { id: true, code: true, longUrl: true, createdAt: true, tags: true },
            }),
            this.prisma.link.count({ where: { createdBy: 'anonymous' } }),
        ]);
        return { items, total, page, limit };
    }
    async findById(id) {
        return this.prisma.link.findUnique({ where: { id } });
    }
    async findByCode(code) {
        return this.prisma.link.findUnique({ where: { code } });
    }
};
exports.LinksService = LinksService;
exports.LinksService = LinksService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], LinksService);
//# sourceMappingURL=links.service.js.map