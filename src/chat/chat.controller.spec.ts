import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import type { CreateChatDto } from './dto/create-chat.dto';
import { Response } from 'express';

describe('ChatController', () => {
  let controller: ChatController;
  let service: ChatService;

  const mockChatService = {
    create: jest.fn(),
  };

  const mockResponse = {
    json: jest.fn(),
    status: jest.fn().mockReturnThis(),
    setHeader: jest.fn(),
    write: jest.fn(),
    end: jest.fn(),
  } as unknown as Response;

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

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return completion result when not streaming', async () => {
    const createChatDto: CreateChatDto = {
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello' }],
      stream: false,
    };

    const expectedResult = {
      id: 'chatcmpl-123',
      object: 'chat.completion',
      created: 1677652288,
      model: 'gpt-3.5-turbo-0613',
      choices: [{ index: 0, message: { role: 'assistant', content: 'Hello there!' }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 9, completion_tokens: 12, total_tokens: 21 },
    };

    mockChatService.create.mockResolvedValue(expectedResult);

    await controller.create(createChatDto, mockResponse);

    expect(service.create).toHaveBeenCalledWith(createChatDto);
    expect(mockResponse.json).toHaveBeenCalledWith(expectedResult);
  });

  it('should handle streaming response', async () => {
    const createChatDto: CreateChatDto = {
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello' }],
      stream: true,
    };

    async function* mockStream() {
      yield { id: '1', choices: [{ delta: { content: 'Hello' } }] };
      yield { id: '2', choices: [{ delta: { content: ' World' } }] };
    }

    mockChatService.create.mockResolvedValue(mockStream());

    await controller.create(createChatDto, mockResponse);

    expect(service.create).toHaveBeenCalledWith(createChatDto);
    expect(mockResponse.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
    expect(mockResponse.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-cache');
    expect(mockResponse.setHeader).toHaveBeenCalledWith('Connection', 'keep-alive');
    expect(mockResponse.write).toHaveBeenCalledTimes(2);
    expect(mockResponse.end).toHaveBeenCalled();
  });

  it('should handle errors', async () => {
    const createChatDto: CreateChatDto = {
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello' }],
    };

    const error = { status: 400, message: 'Bad Request' };
    mockChatService.create.mockRejectedValue(error);

    await controller.create(createChatDto, mockResponse);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith(error);
  });
});
