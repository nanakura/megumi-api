import { Controller, Post, Body, Res, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { ChatService } from './chat.service';
import type { CreateChatDto } from './dto/create-chat.dto';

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

        try {
          for await (const chunk of completion as any) {
            res.write(`data: ${JSON.stringify(chunk)}\n\n`);
          }
          res.write('data: [DONE]\n\n');
        } catch (streamError) {
          // If headers are already sent, we cannot send a JSON error response.
          // We might write an error event or just end the stream.
          console.error('Error during streaming:', streamError);
          // Attempt to send an error event if the client is listening
          res.write(`data: ${JSON.stringify({ error: 'Stream failed' })}\n\n`);
        } finally {
            res.end();
        }
      } else {
        res.json(completion);
      }
    } catch (error: any) {
       // If response is already started (e.g. headers sent), we shouldn't try to send another response
       if (res.headersSent) {
           console.error('Error after headers sent:', error);
           res.end();
           return;
       }

      const status = error.status || HttpStatus.INTERNAL_SERVER_ERROR;
      throw new HttpException(error.message || 'Internal Server Error', status);
    }
  }
}
