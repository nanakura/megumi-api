import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { ConfigService } from '@nestjs/config';
import { CreateChatDto } from './dto/create-chat.dto';
import { Response } from 'express';
import { HttpException, HttpStatus } from '@nestjs/common';

describe('ChatController', () => {
  let controller: ChatController;
  let chatService: ChatService;

  const mockChatService = {
    create: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChatController],
      providers: [
        { provide: ChatService, useValue: mockChatService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    controller = module.get<ChatController>(ChatController);
    chatService = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should return completion result when not streaming', async () => {
      const createChatDto: CreateChatDto = {
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: 'Hello' }],
      };
      const mockResult = { choices: [{ message: { content: 'Hi' } }] };
      mockChatService.create.mockResolvedValue(mockResult);

      const res = {
        json: jest.fn(),
      } as unknown as Response;

      await controller.create(createChatDto, res);

      expect(chatService.create).toHaveBeenCalledWith(createChatDto);
      expect(res.json).toHaveBeenCalledWith(mockResult);
    });

    it('should handle errors', async () => {
      const createChatDto: CreateChatDto = {
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: 'Hello' }],
      };
      const error = { status: 400, message: 'Bad Request' };
      mockChatService.create.mockRejectedValue(error);

      const res = {
        json: jest.fn(),
      } as unknown as Response;

      await expect(controller.create(createChatDto, res)).rejects.toThrow(HttpException);
      await expect(controller.create(createChatDto, res)).rejects.toHaveProperty('status', 400);
    });

    it('should stream response when stream is true', async () => {
      const createChatDto: CreateChatDto = {
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: 'Hello' }],
        stream: true,
      };

      async function* mockStream() {
        yield { choices: [{ delta: { content: 'H' } }] };
        yield { choices: [{ delta: { content: 'i' } }] };
      }

      mockChatService.create.mockResolvedValue(mockStream());

      const res = {
        setHeader: jest.fn(),
        write: jest.fn(),
        end: jest.fn(),
      } as unknown as Response;

      await controller.create(createChatDto, res);

      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
      expect(res.write).toHaveBeenCalledTimes(3); // 2 chunks + [DONE]
      expect(res.end).toHaveBeenCalled();
    });
  });
});
