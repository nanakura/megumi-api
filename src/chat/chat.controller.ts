import { Controller, Post, Body, Res, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import OpenAI from 'openai';
import { ChatService } from './chat.service';
import type { CreateChatDto } from './dto/create-chat.dto';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async create(@Body() createChatDto: CreateChatDto, @Res() res: Response) {
    try {
      const response = await this.chatService.create(createChatDto);

      if (createChatDto.stream) {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        const stream = response as AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>;

        for await (const chunk of stream) {
          res.write(`data: ${JSON.stringify(chunk)}\n\n`);
        }
        res.end();
      } else {
        res.json(response);
      }
    } catch (error: any) {
      if (res.headersSent) {
        res.end();
      } else {
        const status = error.status || HttpStatus.INTERNAL_SERVER_ERROR;
        res.status(status).json({
          statusCode: status,
          message: error.message,
        });
      }
    }
  }
}
