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
  };
});

describe('ChatService', () => {
  let service: ChatService;
  let configService: ConfigService;
  let openai: OpenAI;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'OPENAI_API_KEY') return 'test-api-key';
              if (key === 'OPENAI_BASE_URL') return 'https://api.openai.com/v1';
              return null;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
    configService = module.get<ConfigService>(ConfigService);
    openai = (service as any).openai;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should call openai.chat.completions.create', async () => {
    const createChatDto: any = {
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello' }],
    };
    const expectedResult = { id: 'test' };

    (openai.chat.completions.create as jest.Mock).mockResolvedValue(expectedResult);

    const result = await service.create(createChatDto);

    expect(openai.chat.completions.create).toHaveBeenCalledWith(createChatDto);
    expect(result).toEqual(expectedResult);
  });
});
