import { Body, Controller, Post, Res } from '@nestjs/common';
import { Response } from 'express';
import OpenAI from 'openai';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async create(@Body() createChatDto: CreateChatDto, @Res() res: Response) {
    try {
      const stream = (await this.chatService.create(
        createChatDto,
      )) as AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>;

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      for await (const chunk of stream) {
        res.write(`data: ${JSON.stringify(chunk)}\n\n`);
      }

      res.end();
    } catch (error) {
      if (res.headersSent) {
        res.end();
        return;
      }

      if (error && typeof error === 'object' && 'status' in error) {
        res.status((error as any).status).json(error);
      } else {
        res.status(500).json({
          statusCode: 500,
          message: 'Internal Server Error',
        });
      }
    }
  }
}
