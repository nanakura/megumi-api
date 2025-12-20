import { Controller, Post, Body, Res } from '@nestjs/common';
import { ChatService } from './chat.service';
import type { CreateChatDto } from './dto/create-chat.dto';
import type { Response } from 'express';
import { Stream } from 'openai/streaming';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async create(@Body() createChatDto: CreateChatDto, @Res() res: Response) {
    try {
      const response = await this.chatService.create(createChatDto);

      if (response instanceof Stream) {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        for await (const chunk of response) {
          res.write(`data: ${JSON.stringify(chunk)}\n\n`);
        }
        res.end();
      } else {
        res.json(response);
      }
    } catch (error) {
      // Forward the error from OpenAI API
      if (error && error.status) {
         res.status(error.status).json(error);
      } else {
         res.status(500).json({ message: 'Internal Server Error', error: String(error) });
      }
    }
  }
}
