import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';
import { Response } from 'express';
import { HttpException, HttpStatus } from '@nestjs/common';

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
    it('should return JSON response when streaming is disabled', async () => {
      const createChatDto: CreateChatDto = { messages: [{ role: 'user', content: 'hello' }], model: 'gpt-3.5-turbo', stream: false };
      const expectedResponse = { id: 'chatcmpl-123', choices: [] };
      (chatService.create as jest.Mock).mockResolvedValue(expectedResponse);

      const res = {
        json: jest.fn(),
        setHeader: jest.fn(),
      } as unknown as Response;

      await controller.create(createChatDto, res);

      expect(chatService.create).toHaveBeenCalledWith(createChatDto);
      expect(res.json).toHaveBeenCalledWith(expectedResponse);
    });

    it('should handle streaming response', async () => {
      const createChatDto: CreateChatDto = { messages: [{ role: 'user', content: 'hello' }], model: 'gpt-3.5-turbo', stream: true };

      async function* mockStream() {
        yield { id: '1', choices: [{ delta: { content: 'Hello' } }] };
        yield { id: '2', choices: [{ delta: { content: ' World' } }] };
      }

      (chatService.create as jest.Mock).mockResolvedValue(mockStream());

      const res = {
        setHeader: jest.fn(),
        write: jest.fn(),
        end: jest.fn(),
      } as unknown as Response;

      await controller.create(createChatDto, res);

      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
      expect(res.write).toHaveBeenCalledTimes(2);
      expect(res.end).toHaveBeenCalled();
    });

    it('should throw HttpException on error with status', async () => {
      const createChatDto: CreateChatDto = { messages: [], model: 'gpt-3.5-turbo' };
      const error = { message: 'Bad Request', status: 400 };
      (chatService.create as jest.Mock).mockRejectedValue(error);

      const res = {
         json: jest.fn()
      } as unknown as Response;

      await expect(controller.create(createChatDto, res)).rejects.toThrow(HttpException);
      await expect(controller.create(createChatDto, res)).rejects.toHaveProperty('status', 400);
    });

     it('should throw Internal Server Error on unknown error', async () => {
      const createChatDto: CreateChatDto = { messages: [], model: 'gpt-3.5-turbo' };
      const error = { message: 'Something went wrong' };
      (chatService.create as jest.Mock).mockRejectedValue(error);

      const res = {
         json: jest.fn()
      } as unknown as Response;

      await expect(controller.create(createChatDto, res)).rejects.toThrow(HttpException);
      await expect(controller.create(createChatDto, res)).rejects.toHaveProperty('status', HttpStatus.INTERNAL_SERVER_ERROR);
    });
  });
});
