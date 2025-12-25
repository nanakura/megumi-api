import { Test, TestingModule } from '@nestjs/testing';
import { ChatService } from './chat.service';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

// Mock OpenAI
jest.mock('openai', () => {
  return class OpenAI {
    chat = {
      completions: {
        create: jest.fn(),
      },
    };
    constructor(options: any) {
       (this as any).apiKey = options.apiKey;
       (this as any).baseURL = options.baseURL;
    }
  };
});

describe('ChatService', () => {
  let service: ChatService;
  let configService: ConfigService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'OPENAI_API_KEY') return 'test-key';
              if (key === 'OPENAI_BASE_URL') return 'http://test-url';
              return null;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should call openai.chat.completions.create', async () => {
    const createChatDto: any = {
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello' }],
    };

    // Access the private openai instance to mock the method
    // In a real scenario we might want to dependency inject OpenAI or spy on the prototype
    // But since we mocked the class constructor, we can just assume it works or spy on the instance

    // Better way: access the mock via the module or just trust the mock class we defined
    // Since we mocked 'openai' module, the `new OpenAI(...)` inside the service created an instance of our mock class.

    // However, capturing the instance created inside the service is tricky without DI injection of the client wrapper.
    // Given the simple implementation, we can verify that the service calls the method on the property.

    // Let's spy on the mock implementation if possible, or just verify the service method returns what the mock returns.

    const mockCreate = jest.fn().mockResolvedValue('test-response');
    (service as any).openai.chat.completions.create = mockCreate;

    const result = await service.create(createChatDto);

    expect(mockCreate).toHaveBeenCalledWith(createChatDto);
    expect(result).toBe('test-response');
  });
});
