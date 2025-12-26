import { Controller, Post, Body, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ChatService } from './chat.service';
import type { CreateChatDto } from './dto/create-chat.dto';
import type { Stream } from 'openai/streaming';
import type { OpenAI } from 'openai';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async create(@Body() createChatDto: CreateChatDto, @Res() res: Response) {
    try {
      if (createChatDto.stream) {
        const stream = await this.chatService.create(createChatDto) as Stream<OpenAI.Chat.Completions.ChatCompletionChunk>;
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        try {
            for await (const chunk of stream) {
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            }
        } catch (error) {
             // If streaming fails mid-stream, we can't really change the status code anymore.
             // We can end the stream, potentially with an error event if the client supports it,
             // or just log it and end.
             console.error('Error during streaming:', error);
             res.end(); // Ensure connection closes
             return;
        }
        res.end();
      } else {
        const result = await this.chatService.create(createChatDto);
        res.json(result);
      }
    } catch (error: any) {
        // Only attempt to send error JSON if headers haven't been sent.
        if (!res.headersSent) {
             res.status(error.status || 500).json(error);
        } else {
            console.error('Error after headers sent:', error);
            res.end();
        }
    }
  }
}
