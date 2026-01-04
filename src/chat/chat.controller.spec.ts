import { Test, TestingModule } from '@nestjs/testing';
import { Response } from 'express';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';

describe('ChatController', () => {
  let controller: ChatController;
  let chatService: ChatService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChatController],
      providers: [
        {
          provide: ChatService,
          useValue: {
            create: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ChatController>(ChatController);
    chatService = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should return JSON response when streaming is false', async () => {
      const dto: any = { messages: [], model: 'gpt-3.5-turbo', stream: false };
      const expectedResponse = { id: 'test-id' };
      (chatService.create as jest.Mock).mockResolvedValue(expectedResponse);

      const res: Partial<Response> = {
        json: jest.fn(),
      };

      await controller.create(dto, res as Response);

      expect(chatService.create).toHaveBeenCalledWith(dto);
      expect(res.json).toHaveBeenCalledWith(expectedResponse);
    });

    it('should handle streaming response', async () => {
      const dto: any = { messages: [], model: 'gpt-3.5-turbo', stream: true };
      const chunk = { id: 'chunk-1' };
      const asyncIterable = {
        async *[Symbol.asyncIterator]() {
          yield chunk;
        },
      };
      (chatService.create as jest.Mock).mockResolvedValue(asyncIterable);

      const res: Partial<Response> = {
        setHeader: jest.fn(),
        write: jest.fn(),
        end: jest.fn(),
      };

      await controller.create(dto, res as Response);

      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'text/event-stream',
      );
      expect(res.write).toHaveBeenCalledWith(
        `data: ${JSON.stringify(chunk)}\n\n`,
      );
      expect(res.end).toHaveBeenCalled();
    });

    it('should handle errors', async () => {
      const dto: any = { messages: [] };
      const error = { status: 400, message: 'Bad Request' };
      (chatService.create as jest.Mock).mockRejectedValue(error);

      const res: Partial<Response> = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await controller.create(dto, res as Response);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        statusCode: 400,
        message: 'Bad Request',
      });
    });
  });
});
