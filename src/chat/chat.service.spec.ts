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
            get: jest.fn().mockImplementation((key) => {
              if (key === 'OPENAI_API_KEY') return 'test-key';
              if (key === 'OPENAI_BASE_URL') return 'https://api.openai.com/v1';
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

  it('should create chat completion', async () => {
    const createChatDto: any = { messages: [{ role: 'user', content: 'hello' }], model: 'gpt-3.5-turbo' };
    const expectedResult = { id: 'chatcmpl-123', object: 'chat.completion', created: 1677652288, model: 'gpt-3.5-turbo', choices: [] };

    // Get the mock instance of OpenAI
    const openaiMock = (service as any).openai;
    (openaiMock.chat.completions.create as jest.Mock).mockResolvedValue(expectedResult);

    const result = await service.create(createChatDto);
    expect(result).toBe(expectedResult);
    expect(openaiMock.chat.completions.create).toHaveBeenCalledWith(createChatDto);
  });
});
