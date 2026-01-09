import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { Response } from 'express';
import type { CreateChatDto } from './dto/create-chat.dto';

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
    it('should return json response when stream is false', async () => {
      const createChatDto: CreateChatDto = {
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: 'hello' }],
        stream: false,
      };
      const mockResponse = { id: 'test-id', choices: [] };
      (chatService.create as jest.Mock).mockResolvedValue(mockResponse);

      const res = {
        json: jest.fn(),
        setHeader: jest.fn(),
        write: jest.fn(),
        end: jest.fn(),
        status: jest.fn().mockReturnThis(),
      } as unknown as Response;

      await controller.create(createChatDto, res);

      expect(chatService.create).toHaveBeenCalledWith(createChatDto);
      expect(res.json).toHaveBeenCalledWith(mockResponse);
    });

    it('should handle streaming response', async () => {
       const createChatDto: CreateChatDto = {
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: 'hello' }],
        stream: true,
      };

      const mockAsyncIterable = {
        async *[Symbol.asyncIterator]() {
          yield { id: 'chunk1', choices: [] };
          yield { id: 'chunk2', choices: [] };
        },
      };

      (chatService.create as jest.Mock).mockResolvedValue(mockAsyncIterable);

      const res = {
        setHeader: jest.fn(),
        write: jest.fn(),
        end: jest.fn(),
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      } as unknown as Response;

      await controller.create(createChatDto, res);

      expect(chatService.create).toHaveBeenCalledWith(createChatDto);
      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
      expect(res.write).toHaveBeenCalledTimes(2);
      expect(res.end).toHaveBeenCalled();
    });
  });
});
