import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { ConfigService } from '@nestjs/config';
import { Stream } from 'openai/streaming';

// Mock ConfigService
const mockConfigService = {
  get: jest.fn((key: string) => {
    if (key === 'APIKEY') return 'test-api-key';
    if (key === 'BASE_URL') return 'https://api.openai.com/v1';
    return null;
  }),
};

// Mock ChatService
const mockChatService = {
  create: jest.fn(),
};

describe('ChatController', () => {
  let controller: ChatController;
  let service: ChatService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChatController],
      providers: [
        { provide: ChatService, useValue: mockChatService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    controller = module.get<ChatController>(ChatController);
    service = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should return a response for non-streaming request', async () => {
      const createChatDto: any = { messages: [{ role: 'user', content: 'Hello' }] };
      const expectedResponse = { choices: [{ message: { content: 'Hello there' } }] };

      mockChatService.create.mockResolvedValue(expectedResponse);

      const res: any = {
        json: jest.fn(),
        status: jest.fn().mockReturnThis(),
      };

      await controller.create(createChatDto, res);

      expect(service.create).toHaveBeenCalledWith(createChatDto);
      expect(res.json).toHaveBeenCalledWith(expectedResponse);
    });

    it('should handle streaming response', async () => {
      const createChatDto: any = { messages: [{ role: 'user', content: 'Hello' }], stream: true };

      // Mock Stream
      // We need an object that is instanceof Stream (or has compatible prototype) and is async iterable

      // Since Stream is a class from 'openai/streaming', let's try to mock it.
      // Or we can create a real instance of Stream if possible, or just mock the prototype chain if needed.
      // The controller checks `response instanceof Stream`.

      // We can use `Object.create(Stream.prototype)` to pass the check.

      const mockStreamIterator = async function* () {
        yield { choices: [{ delta: { content: 'Hello' } }] };
        yield { choices: [{ delta: { content: ' there' } }] };
      };

      const mockStreamResponse = Object.create(Stream.prototype);
      mockStreamResponse[Symbol.asyncIterator] = mockStreamIterator;

      mockChatService.create.mockResolvedValue(mockStreamResponse);

      const res: any = {
        setHeader: jest.fn(),
        write: jest.fn(),
        end: jest.fn(),
        json: jest.fn(),
        status: jest.fn().mockReturnThis(),
      };

      await controller.create(createChatDto, res);

      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
      expect(res.write).toHaveBeenCalledWith('data: {"choices":[{"delta":{"content":"Hello"}}]}\n\n');
      expect(res.write).toHaveBeenCalledWith('data: {"choices":[{"delta":{"content":" there"}}]}\n\n');
      expect(res.end).toHaveBeenCalled();
    });
  });
});
