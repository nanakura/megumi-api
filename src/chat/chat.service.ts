import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { CreateChatDto } from './dto/create-chat.dto';

@Injectable()
export class ChatService {
  private openai: OpenAI;

  constructor(private readonly configService: ConfigService) {
    this.openai = new OpenAI({
      apiKey: this.configService.get<string>('OPENAI_API_KEY'),
      baseURL: this.configService.get<string>('OPENAI_BASE_URL'),
    });
  }

  create(createChatDto: CreateChatDto) {
    return this.openai.chat.completions.create({
      ...createChatDto,
      stream: true,
    });
  }
}
