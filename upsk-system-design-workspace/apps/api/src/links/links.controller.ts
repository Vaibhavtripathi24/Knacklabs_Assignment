import { Controller, Post, Get, Param, Body, Query, Req, NotFoundException } from '@nestjs/common';
import type { Request } from 'express';
import { LinksService } from './links.service';
import { CreateLinkDto } from './dto/create-link.dto';

@Controller('links')
export class LinksController {
  constructor(private readonly linksService: LinksService) {}

  @Post()
  async create(@Body() dto: CreateLinkDto, @Req() req: Request) {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    return this.linksService.create(dto, baseUrl);
  }

  @Get()
  async findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.linksService.findAll(Number(page), Number(limit));
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const link = await this.linksService.findById(id);
    if (!link) throw new NotFoundException('Link not found');
    return link;
  }
}
