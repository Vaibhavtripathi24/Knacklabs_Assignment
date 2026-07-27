import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthController } from './health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { LinksModule } from './links/links.module';
import { RedirectModule } from './redirect/redirect.module';

@Module({
  imports: [PrismaModule, LinksModule, RedirectModule],
  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule {}