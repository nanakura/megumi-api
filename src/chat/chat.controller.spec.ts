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

  const mockResponse = {
    setHeader: jest.fn(),
    write: jest.fn(),
    end: jest.fn(),
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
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

  it('should handle streaming response successfully', async () => {
    const createChatDto: any = { messages: [], model: 'gpt-3.5-turbo' };
    const mockStream = (async function* () {
      yield { id: '1', choices: [{ delta: { content: 'Hello' } }] };
      yield { id: '2', choices: [{ delta: { content: ' World' } }] };
    })();

    mockChatService.create.mockResolvedValue(mockStream);

    await controller.create(createChatDto, mockResponse);

    expect(service.create).toHaveBeenCalledWith(createChatDto);
    expect(mockResponse.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
    expect(mockResponse.write).toHaveBeenCalledWith(expect.stringContaining('Hello'));
    expect(mockResponse.write).toHaveBeenCalledWith(expect.stringContaining('World'));
    expect(mockResponse.end).toHaveBeenCalled();
  });

  it('should handle errors correctly', async () => {
    const createChatDto: any = { messages: [], model: 'gpt-3.5-turbo' };
    const error = { status: 400, message: 'Bad Request' };

    mockChatService.create.mockRejectedValue(error);

    await controller.create(createChatDto, mockResponse);

    expect(mockResponse.status).toHaveBeenCalledWith(400);
    expect(mockResponse.json).toHaveBeenCalledWith(error);
  });

  it('should handle unknown errors as 500', async () => {
    const createChatDto: any = { messages: [], model: 'gpt-3.5-turbo' };
    const error = new Error('Unknown error');

    mockChatService.create.mockRejectedValue(error);

    await controller.create(createChatDto, mockResponse);

    expect(mockResponse.status).toHaveBeenCalledWith(500);
    expect(mockResponse.json).toHaveBeenCalledWith({
      statusCode: 500,
      message: 'Internal Server Error',
    });
  });
});
