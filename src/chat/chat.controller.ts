import { Body, Controller, Post, Res } from '@nestjs/common';
import { Response } from 'express';
import type { Stream } from 'openai/streaming';
import type OpenAI from 'openai';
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

        const stream = response as Stream<OpenAI.Chat.Completions.ChatCompletionChunk>;

        for await (const chunk of stream) {
          res.write(`data: ${JSON.stringify(chunk)}\n\n`);
        }

        res.write('data: [DONE]\n\n');
        res.end();
      } else {
        res.json(response);
      }
    } catch (error: any) {
      if (error.status) {
        res.status(error.status).json(error);
      } else {
        res.status(500).json({ message: 'Internal Server Error' });
      }
    }
  }
}
