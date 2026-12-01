import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { UserModule } from '@/service/users/users.module';
import { ScheduleAiController } from './schedule-ai.controller';
import { ScheduleAiService } from './schedule-ai.service';

@Module({
  imports: [HttpModule, UserModule],
  controllers: [ScheduleAiController],
  providers: [ScheduleAiService],
})
export class ScheduleAiModule {}
