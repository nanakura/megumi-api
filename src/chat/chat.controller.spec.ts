import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';
import { Response } from 'express';
import OpenAI from 'openai';
import { Stream } from 'openai/streaming';

describe('ChatController', () => {
  let controller: ChatController;
  let service: ChatService;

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
    service = module.get<ChatService>(ChatService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should handle non-streaming response', async () => {
    const createChatDto: CreateChatDto = { messages: [], model: 'gpt-3.5-turbo', stream: false };
    const mockResult = { id: 'test-id', choices: [] };
    mockChatService.create.mockResolvedValue(mockResult);

    await controller.create(createChatDto, mockResponse);

    expect(service.create).toHaveBeenCalledWith(createChatDto);
    expect(mockResponse.json).toHaveBeenCalledWith(mockResult);
  });

  it('should handle streaming response', async () => {
    const createChatDto: CreateChatDto = { messages: [], model: 'gpt-3.5-turbo', stream: true };

    async function* mockStreamGenerator() {
      yield { choices: [{ delta: { content: 'Hello' } }] };
      yield { choices: [{ delta: { content: ' World' } }] };
    }
    const mockStream = mockStreamGenerator() as Stream<OpenAI.Chat.Completions.ChatCompletionChunk>;

    mockChatService.create.mockResolvedValue(mockStream);

    await controller.create(createChatDto, mockResponse);

    expect(service.create).toHaveBeenCalledWith(createChatDto);
    expect(mockResponse.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
    expect(mockResponse.write).toHaveBeenCalledTimes(2);
    expect(mockResponse.end).toHaveBeenCalled();
  });

  it('should handle errors', async () => {
     const createChatDto: CreateChatDto = { messages: [], model: 'gpt-3.5-turbo' };
     const error = { status: 400, message: 'Bad Request' };
     mockChatService.create.mockRejectedValue(error);

     await controller.create(createChatDto, mockResponse);

     expect(mockResponse.status).toHaveBeenCalledWith(400);
     expect(mockResponse.json).toHaveBeenCalledWith(error);
  });

  it('should handle unknown errors', async () => {
     const createChatDto: CreateChatDto = { messages: [], model: 'gpt-3.5-turbo' };
     const error = { message: 'Something went wrong' };
     mockChatService.create.mockRejectedValue(error);

     await controller.create(createChatDto, mockResponse);

     expect(mockResponse.status).toHaveBeenCalledWith(500);
     expect(mockResponse.json).toHaveBeenCalledWith({ message: 'Internal Server Error' });
  });
});
