import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateChatDto } from './dto/create-chat.dto';
import OpenAI from 'openai';
import { ChatCompletionChunk } from 'openai/resources/chat/completions';
import { Stream } from 'openai/streaming';

@Injectable()
export class ChatService {
  private openai: OpenAI;

  constructor(private configService: ConfigService) {
    this.openai = new OpenAI({
      apiKey: this.configService.get<string>('APIKEY'),
      baseURL: this.configService.get<string>('BASE_URL'),
    });
  }

  async create(createChatDto: CreateChatDto) {
    // Cast to any to bypass strict type checks for specific OpenAI models
    // since we support any model name via the DTO
    const params: any = {
      ...createChatDto,
    };

    return await this.openai.chat.completions.create(params);
  }
}
