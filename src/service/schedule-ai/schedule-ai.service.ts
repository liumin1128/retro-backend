import { HttpService } from '@nestjs/axios';
import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isAxiosError } from 'axios';
import { Readable } from 'node:stream';
import { ScheduleAiRequestDto } from './schedule-ai.dto';
import { scheduleSystemMessage, scheduleTools } from './schedule-ai.tools';

@Injectable()
export class ScheduleAiService {
  constructor(
    private readonly config: ConfigService,
    private readonly http: HttpService,
  ) {}

  async stream(request: ScheduleAiRequestDto, signal: AbortSignal) {
    const key = this.config.get<string>('DEEPSEEK_API_KEY');
    if (!key?.trim()) {
      throw new ServiceUnavailableException('后端缺少 DEEPSEEK_API_KEY 配置');
    }

    try {
      const { data } = await this.http.axiosRef.post<Readable>(
        'https://api.deepseek.com/chat/completions',
        {
          model: 'deepseek-flash',
          thinking: { type: 'disabled' },
          messages: [
            scheduleSystemMessage(request.today, request.viewDate),
            ...request.messages,
          ],
          tools: scheduleTools,
          stream: true,
          max_tokens: 2048,
        },
        {
          headers: { Authorization: `Bearer ${key.trim()}` },
          responseType: 'stream',
          timeout: 60_000,
          signal,
        },
      );
      return data;
    } catch (error) {
      if (isAxiosError<Readable>(error)) {
        error.response?.data?.destroy();
        if (error.response?.status === 429) {
          throw new ServiceUnavailableException(
            'DeepSeek 请求频繁，请稍后重试',
          );
        }
      }
      throw new BadGatewayException('DeepSeek 请求失败，请稍后重试');
    }
  }
}
