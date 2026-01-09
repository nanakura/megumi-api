import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ChatService } from './chat.service';
import OpenAI from 'openai';

// Mock OpenAI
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
  let openai: OpenAI;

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
    // Access the private openai property for testing if needed, or better, inspect calls
    // Since it's private, we can't access it directly in TS easily without casting
    openai = (service as any).openai;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create chat completion', async () => {
    const createDto: any = { model: 'gpt-3.5-turbo', messages: [] };
    const mockResponse = { choices: [] };

    (openai.chat.completions.create as jest.Mock).mockResolvedValue(mockResponse);

    const result = await service.create(createDto);
    expect(result).toBe(mockResponse);
    expect(openai.chat.completions.create).toHaveBeenCalledWith(createDto);
  });
});
