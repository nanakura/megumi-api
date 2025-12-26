import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';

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
        {
          provide: ChatService,
          useValue: mockChatService,
        },
        {
            provide: ConfigService,
            useValue: mockConfigService,
        }
      ],
    }).compile();

    controller = module.get<ChatController>(ChatController);
    chatService = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return JSON response when stream is false', async () => {
      const dto: any = { stream: false };
      const expectedResult = { id: 'test' };
      mockChatService.create.mockResolvedValue(expectedResult);

      const res = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
      } as unknown as Response;

      await controller.create(dto, res);

      expect(chatService.create).toHaveBeenCalledWith(dto);
      expect(res.json).toHaveBeenCalledWith(expectedResult);
  });

   it('should handle errors', async () => {
      const dto: any = { stream: false };
      const error = { status: 400, message: 'Bad Request' };
      mockChatService.create.mockRejectedValue(error);

      const res = {
          json: jest.fn(),
          status: jest.fn().mockReturnThis(),
      } as unknown as Response;

      await controller.create(dto, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(error);
  });
});
