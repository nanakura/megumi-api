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
    constructor(config: any) {}
  };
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
            get: jest.fn().mockImplementation((key) => {
              if (key === 'OPENAI_API_KEY') return 'test-key';
              if (key === 'OPENAI_BASE_URL') return 'test-url';
              return null;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
    openai = (service as any).openai;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should call openai.chat.completions.create with correct parameters', async () => {
    const createChatDto: any = { messages: [{ role: 'user', content: 'Hello' }], model: 'gpt-3.5-turbo' };
    const expectedResponse = { id: 'chatcmpl-123', choices: [] };

    (openai.chat.completions.create as jest.Mock).mockResolvedValue(expectedResponse);

    const result = await service.create(createChatDto);

    expect(openai.chat.completions.create).toHaveBeenCalledWith(createChatDto);
    expect(result).toEqual(expectedResponse);
  });
});
