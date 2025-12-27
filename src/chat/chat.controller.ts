import { Controller, Post, Body, Res } from '@nestjs/common';
import { Response } from 'express';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';
import OpenAI from 'openai';
import { Stream } from 'openai/streaming';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async create(@Body() createChatDto: CreateChatDto, @Res() res: Response) {
    try {
      const result = await this.chatService.create(createChatDto);

      if (createChatDto.stream) {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        const stream = result as Stream<OpenAI.Chat.Completions.ChatCompletionChunk>;

        for await (const chunk of stream) {
          res.write(`data: ${JSON.stringify(chunk)}\n\n`);
        }
        res.end();
      } else {
        res.json(result);
      }
    } catch (error: any) {
      if (error.status) {
        res.status(error.status).json(error);
      } else {
        res.status(500).json({
          statusCode: 500,
          message: 'Internal Server Error',
        });
      }
    }
  }
}
