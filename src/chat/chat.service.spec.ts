import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ChatService } from './chat.service';
import OpenAI from 'openai';

// Mock OpenAI
jest.mock('openai', () => {
  return class OpenAI {
    chat = {
      completions: {
        create: jest.fn(),
      },
    };
    constructor(public options: any) {}
  };
});

describe('ChatService', () => {
  let service: ChatService;
  let mockConfigService: Partial<ConfigService>;

  beforeEach(async () => {
    mockConfigService = {
      get: jest.fn().mockReturnValue('test-value'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should call openai.chat.completions.create', async () => {
    const createChatDto: any = { messages: [], model: 'gpt-3.5-turbo' };
    const mockResponse = { id: 'test-id', choices: [] };

    // Access the mocked OpenAI instance from the service
    // Since 'openai' is private, we access it via 'any' casting or simpler, we can spy on the instance if we had access.
    // However, since we mocked the class constructor, we can't easily get the specific instance used inside the service unless we expose it or use a different mocking strategy.
    // But since the mock returns a class, `new OpenAI` returns an object with the structure we defined.
    // The issue is that `jest.mock` happens before imports, so the service uses the mock.

    // To verify the call, we can check if the method on the "instance" was called.
    // But we don't have reference to the instance created inside the service.
    // A common pattern is to rely on the fact that `openai` instance methods are what we are mocking.

    // Let's spy on the internal openai property (casting to any to access private property)
    const openaiInstance = (service as any).openai;
    openaiInstance.chat.completions.create.mockResolvedValue(mockResponse);

    const result = await service.create(createChatDto);

    expect(openaiInstance.chat.completions.create).toHaveBeenCalledWith(createChatDto);
    expect(result).toEqual(mockResponse);
  });
});
