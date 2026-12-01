import {
  Body,
  Controller,
  ForbiddenException,
  Post,
  Req,
  Res,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { pipeline } from 'node:stream/promises';
import { JwtAuthGuard } from '@/service/auth/auth.guard';
import type { SignUserPayload } from '@/service/auth/auth.service';
import { UsersService } from '@/service/users/users.service';
import { ScheduleAiRequestDto } from './schedule-ai.dto';
import { ScheduleAiService } from './schedule-ai.service';

@Controller('schedule-ai')
@UseGuards(JwtAuthGuard)
export class ScheduleAiController {
  constructor(
    private readonly ai: ScheduleAiService,
    private readonly users: UsersService,
  ) {}

  @Post('chat')
  async chat(
    @Req() request: Request & { user: SignUserPayload },
    @Res() response: Response,
    @Body(new ValidationPipe({ transform: true, whitelist: true }))
    body: ScheduleAiRequestDto,
  ) {
    const user = await this.users.findById(request.user._id);
    if (!user?.tags?.includes('ComTech')) {
      throw new ForbiddenException('没有排班管理权限');
    }
    if (response.destroyed) return;

    const controller = new AbortController();
    const abort = () => controller.abort();
    response.once('close', abort);

    try {
      const stream = await this.ai.stream(body, controller.signal);
      if (controller.signal.aborted) {
        stream.destroy();
        return;
      }

      response.status(200).set({
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Accel-Buffering': 'no',
      });
      response.flushHeaders();
      await pipeline(stream, response);
    } catch (error) {
      if (!response.headersSent && !controller.signal.aborted) throw error;
    } finally {
      response.off('close', abort);
    }
  }
}
