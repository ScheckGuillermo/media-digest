import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module';
import { ExportController } from './export.controller';
import { ExportService } from './export.service';

@Module({
  imports: [MediaModule],
  controllers: [ExportController],
  providers: [ExportService],
})
export class ExportModule {}
