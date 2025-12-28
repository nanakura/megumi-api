import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { Response } from 'express';

describe('ChatController', () => {
  let controller: ChatController;
  let service: ChatService;

  const mockChatService = {
    create: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChatController],
      providers: [
        {
          provide: ChatService,
          useValue: mockChatService,
        },
      ],
    }).compile();

    controller = module.get<ChatController>(ChatController);
    service = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return a JSON response when streaming is disabled', async () => {
    const createChatDto: any = { messages: [], model: 'gpt-3.5-turbo', stream: false };
    const mockResponse = { id: 'test-id', choices: [] };
    mockChatService.create.mockResolvedValue(mockResponse);

    const res = {
      json: jest.fn(),
    } as unknown as Response;

    await controller.create(createChatDto, res);

    expect(service.create).toHaveBeenCalledWith(createChatDto);
    expect(res.json).toHaveBeenCalledWith(mockResponse);
  });

  it('should handle errors properly', async () => {
    const createChatDto: any = { messages: [], model: 'gpt-3.5-turbo' };
    const error = { status: 400, message: 'Bad Request' };
    mockChatService.create.mockRejectedValue(error);

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    } as unknown as Response;

    await controller.create(createChatDto, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ statusCode: 400, message: 'Bad Request' });
  });
});
