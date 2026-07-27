import { PrismaService } from '../prisma/prisma.service';
import { CreateLinkDto } from './dto/create-link.dto';
export declare class LinksService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    create(dto: CreateLinkDto, baseUrl: string): Promise<{
        id: string;
        code: string;
        short_url: string;
        long_url: string;
        created_at: Date;
    }>;
    findAll(page?: number, limit?: number): Promise<{
        items: {
            tags: string[];
            id: string;
            code: string;
            longUrl: string;
            createdAt: Date;
        }[];
        total: number;
        page: number;
        limit: number;
    }>;
    findById(id: string): Promise<{
        tags: string[];
        id: string;
        code: string;
        longUrl: string;
        createdAt: Date;
        createdBy: string;
        expiresAt: Date | null;
    } | null>;
    findByCode(code: string): Promise<{
        tags: string[];
        id: string;
        code: string;
        longUrl: string;
        createdAt: Date;
        createdBy: string;
        expiresAt: Date | null;
    } | null>;
}
