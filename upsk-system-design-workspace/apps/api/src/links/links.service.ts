import { Injectable, ConflictException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLinkDto } from './dto/create-link.dto';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function generateCode(length = 7): string {
  const bytes = randomBytes(length);
  return Array.from(bytes)
    .map((b) => CHARS[b % CHARS.length])
    .join('');
}

@Injectable()
export class LinksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateLinkDto, baseUrl: string) {
    let code: string;
    let attempts = 0;

    // Retry on code collision (extremely rare)
    while (attempts < 5) {
      code = generateCode();
      try {
        const link = await this.prisma.link.create({
          data: {
            code,
            longUrl: dto.long_url,
            createdBy: 'anonymous', // replaced by auth in Module 04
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
      } catch (err: any) {
        if (err?.code === 'P2002') {
          attempts++;
          continue; // code collision — try again
        }
        throw err;
      }
    }

    throw new ConflictException('Could not generate a unique code. Try again.');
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

  async findById(id: string) {
    return this.prisma.link.findUnique({ where: { id } });
  }

  async findByCode(code: string) {
    return this.prisma.link.findUnique({ where: { code } });
  }
}
