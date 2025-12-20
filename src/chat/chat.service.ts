import { Injectable } from '@nestjs/common';
import { CreateChatDto } from './dto/create-chat.dto';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

@Injectable()
export class ChatService {
  private openai: OpenAI;

  constructor(private configService: ConfigService) {
    this.openai = new OpenAI({
      apiKey: this.configService.get<string>('APIKEY'),
      baseURL: this.configService.get<string>('BASE_URL'),
    });
  }

  create(createChatDto: CreateChatDto) {
    return this.openai.chat.completions.create(createChatDto);
  }
}
