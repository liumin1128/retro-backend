import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  Equals,
  IsArray,
  IsDefined,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

class ToolFunctionDto {
  @IsString()
  @MaxLength(64)
  name: string;

  @IsString()
  @MaxLength(4000)
  arguments: string;
}

class ToolCallDto {
  @IsString()
  @MaxLength(128)
  id: string;

  @Equals('function')
  type: 'function';

  @IsDefined()
  @ValidateNested()
  @Type(() => ToolFunctionDto)
  function: ToolFunctionDto;
}

class ChatMessageDto {
  @IsIn(['user', 'assistant', 'tool'])
  role: 'user' | 'assistant' | 'tool';

  @ValidateIf((message, value) => message.role !== 'assistant' || value != null)
  @IsString()
  @MaxLength(16000)
  content: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(256)
  @ValidateNested({ each: true })
  @Type(() => ToolCallDto)
  tool_calls?: ToolCallDto[];

  @ValidateIf((message) => message.role === 'tool')
  @IsString()
  @MaxLength(128)
  tool_call_id?: string;
}

export class ScheduleAiRequestDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  today: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  viewDate: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(512)
  @ValidateNested({ each: true })
  @Type(() => ChatMessageDto)
  messages: ChatMessageDto[];
}
