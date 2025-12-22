import { Controller, Post, Body, Res } from '@nestjs/common';
import { Response } from 'express';
import { ChatService } from './chat.service';
import type { CreateChatDto } from './dto/create-chat.dto';
import type { Stream } from 'openai/streaming';
import type { ChatCompletionChunk } from 'openai/resources/chat/completions';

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

        const stream = response as Stream<ChatCompletionChunk>;
        for await (const chunk of stream) {
          res.write(`data: ${JSON.stringify(chunk)}\n\n`);
        }
        res.write('data: [DONE]\n\n');
        res.end();
      } else {
        res.json(response);
      }
    } catch (error) {
      // Forward error from OpenAI or internal error
      if (error instanceof Error && 'status' in error) {
        // OpenAI error likely has a status property
        const status = (error as any).status || 500;
        res.status(status).json({
          statusCode: status,
          message: error.message,
        });
      } else if (error instanceof Error) {
        res.status(500).json({
          statusCode: 500,
          message: error.message,
        });
      } else {
        res.status(500).json({
          statusCode: 500,
          message: 'Internal Server Error',
        });
      }
    }
  }
}
