import { Test, TestingModule } from '@nestjs/testing';
import { ChatService } from './chat.service';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

// Mock OpenAI class
jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => {
    return {
      chat: {
        completions: {
          create: jest.fn(),
        },
      },
    };
  });
});

describe('ChatService', () => {
  let service: ChatService;
  let mockOpenAIInstance: any;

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
    // Access the mocked instance
    mockOpenAIInstance = (service as any).openai;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should call openai.chat.completions.create with correct parameters', async () => {
    const createChatDto: any = {
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello' }],
    };
    const mockResponse = { id: 'test-id' };
    mockOpenAIInstance.chat.completions.create.mockResolvedValue(mockResponse);

    const result = await service.create(createChatDto);

    expect(mockOpenAIInstance.chat.completions.create).toHaveBeenCalledWith(createChatDto);
    expect(result).toEqual(mockResponse);
  });
});
