import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';
import { Stream } from 'openai/streaming';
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
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should return JSON response when not streaming', async () => {
      const createChatDto: CreateChatDto = {
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: 'hello' }],
        stream: false,
      };

      const expectedResponse = { id: 'test-id', choices: [] };
      mockChatService.create.mockResolvedValue(expectedResponse);

      await controller.create(createChatDto, mockResponse);

      expect(service.create).toHaveBeenCalledWith(createChatDto);
      expect(mockResponse.json).toHaveBeenCalledWith(expectedResponse);
    });

    it('should handle streaming response', async () => {
      const createChatDto: CreateChatDto = {
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: 'hello' }],
        stream: true,
      };

      // Create a proper async iterable that works with for-await-of
      const asyncIterable = {
        async *[Symbol.asyncIterator]() {
          yield { choices: [{ delta: { content: 'Hello' } }] };
          yield { choices: [{ delta: { content: ' World' } }] };
        }
      };

      // Create the mock stream object
      const mockStream = Object.create(Stream.prototype);
      Object.assign(mockStream, asyncIterable);

      // Crucial: The controller does `if (response instanceof Stream)`
      // So our mock must inherit from Stream.prototype (done above)
      // AND it must be iterable (done above via Symbol.asyncIterator)

      mockChatService.create.mockResolvedValue(mockStream);

      await controller.create(createChatDto, mockResponse);

      expect(service.create).toHaveBeenCalledWith(createChatDto);
      expect(mockResponse.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
      expect(mockResponse.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-cache');
      expect(mockResponse.setHeader).toHaveBeenCalledWith('Connection', 'keep-alive');

      // We expect write to be called for chunks + [DONE]
      // 1st chunk
      expect(mockResponse.write).toHaveBeenCalledWith(
        expect.stringContaining('Hello')
      );
       // 2nd chunk
       expect(mockResponse.write).toHaveBeenCalledWith(
        expect.stringContaining(' World')
      );
      // DONE chunk
      expect(mockResponse.write).toHaveBeenCalledWith('data: [DONE]\n\n');
      expect(mockResponse.end).toHaveBeenCalled();
    });

    it('should handle errors', async () => {
      const createChatDto: CreateChatDto = {
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: 'hello' }],
      };

      const error = new Error('Test error');
      mockChatService.create.mockRejectedValue(error);

      // We expect console.error to be called, let's spy on it to keep output clean
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      await controller.create(createChatDto, mockResponse);

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        statusCode: 500,
        message: 'Internal Server Error',
        error: 'Test error',
      });

      consoleSpy.mockRestore();
    });
  });
});
