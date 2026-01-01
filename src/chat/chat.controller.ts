import { Controller, Post, Body, Res } from '@nestjs/common';
import { Response } from 'express';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';
import type { Stream } from 'openai/streaming';
import type OpenAI from 'openai';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async create(@Body() createChatDto: CreateChatDto, @Res() res: Response) {
    try {
      const result = await this.chatService.create(createChatDto);

      if (createChatDto.stream) {
        const stream = result as Stream<OpenAI.Chat.Completions.ChatCompletionChunk>;
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        for await (const chunk of stream) {
          res.write(`data: ${JSON.stringify(chunk)}\n\n`);
        }
        res.end();
      } else {
        res.json(result);
      }
    } catch (error: any) {
      const status = error.status || 500;
      res.status(status).json({
        statusCode: status,
        message: error.message || 'Internal Server Error',
      });
    }
  }
}
