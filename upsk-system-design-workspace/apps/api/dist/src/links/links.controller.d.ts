import type { Request } from 'express';
import { LinksService } from './links.service';
import { CreateLinkDto } from './dto/create-link.dto';
export declare class LinksController {
    private readonly linksService;
    constructor(linksService: LinksService);
    create(dto: CreateLinkDto, req: Request): Promise<{
        id: string;
        code: string;
        short_url: string;
        long_url: string;
        created_at: Date;
    }>;
    findAll(page?: string, limit?: string): Promise<{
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
    findOne(id: string): Promise<{
        tags: string[];
        id: string;
        code: string;
        longUrl: string;
        createdAt: Date;
        createdBy: string;
        expiresAt: Date | null;
    }>;
}
