import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { Response } from 'express';
import { Stream } from 'openai/streaming';

describe('ChatController', () => {
  let controller: ChatController;
  let chatService: ChatService;

  const mockChatService = {
    create: jest.fn(),
  };

  const mockResponse = {
    setHeader: jest.fn(),
    write: jest.fn(),
    end: jest.fn(),
    json: jest.fn(),
    status: jest.fn().mockReturnThis(),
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
    chatService = module.get<ChatService>(ChatService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should handle non-streaming response', async () => {
    const createChatDto: any = { stream: false };
    const resultData = { id: 'test' };
    mockChatService.create.mockResolvedValue(resultData);

    await controller.create(createChatDto, mockResponse);

    expect(chatService.create).toHaveBeenCalledWith(createChatDto);
    expect(mockResponse.json).toHaveBeenCalledWith(resultData);
  });

  it('should handle streaming response', async () => {
    const createChatDto: any = { stream: true };

    // Async generator to simulate stream
    async function* mockStreamGenerator() {
      yield { choices: [{ delta: { content: 'Hello' } }] };
      yield { choices: [{ delta: { content: ' World' } }] };
    }
    const stream = Stream.fromSSEResponse({
        body: null as any,
        controller: new AbortController(),
    } as any, new AbortController());

    // We mock the iterator behavior manually since creating a real OpenAI Stream is complex
    const asyncIterable = mockStreamGenerator();
    mockChatService.create.mockResolvedValue(asyncIterable);

    await controller.create(createChatDto, mockResponse);

    expect(chatService.create).toHaveBeenCalledWith(createChatDto);
    expect(mockResponse.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
    expect(mockResponse.write).toHaveBeenCalledTimes(2); // Two chunks
    expect(mockResponse.end).toHaveBeenCalled();
  });

  it('should handle errors', async () => {
    const createChatDto: any = { stream: false };
    const error = { status: 400, message: 'Bad Request' };
    mockChatService.create.mockRejectedValue(error);

    await controller.create(createChatDto, mockResponse);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith(error);
  });
});
