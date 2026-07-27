import { Controller, Get, Param, Res, NotFoundException } from '@nestjs/common';
import type { Response } from 'express';
import { LinksService } from '../links/links.service';

@Controller('r')
export class RedirectController {
  constructor(private readonly linksService: LinksService) {}

  @Get(':code')
  async redirect(@Param('code') code: string, @Res() res: Response) {
    try {
      const link = await this.linksService.findByCode(code);

      if (!link) {
        // Generic 404 — never leak internal details
        return res.status(404).json({ statusCode: 404, message: 'Not found' });
      }

      // Check expiry
      if (link.expiresAt && link.expiresAt < new Date()) {
        return res.status(410).json({ statusCode: 410, message: 'Link expired' });
      }

      // 302: temporary redirect — allows us to change destination later
      return res.redirect(302, link.longUrl);
    } catch {
      // Never expose internal errors to public redirect consumers
      return res.status(404).json({ statusCode: 404, message: 'Not found' });
    }
  }
}
