import { Controller, Post, Body, Res } from '@nestjs/common';
import { Response } from 'express';
import type OpenAI from 'openai';
import { Stream } from 'openai/streaming';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async create(@Body() createChatDto: CreateChatDto, @Res() res: Response) {
    try {
      const completion = await this.chatService.create(createChatDto);

      if (createChatDto.stream) {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        for await (const chunk of completion as Stream<OpenAI.Chat.Completions.ChatCompletionChunk>) {
          res.write(`data: ${JSON.stringify(chunk)}\n\n`);
        }
        res.end();
      } else {
        res.json(completion);
      }
    } catch (error: any) {
      if (error.status) {
        res.status(error.status).json(error);
      } else {
        res.status(500).json(error);
      }
    }
  }
}
