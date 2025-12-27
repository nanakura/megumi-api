import { Test, TestingModule } from '@nestjs/testing';
import { ChatService } from './chat.service';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

// Mock OpenAI class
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
    // Access the private openai instance to mock its methods
    openai = (service as any).openai;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should call openai.chat.completions.create', async () => {
    const mockCreate = jest.fn().mockResolvedValue({ choices: [] });
    openai.chat.completions.create = mockCreate;

    const dto: any = { model: 'gpt-3.5-turbo', messages: [] };
    await service.create(dto);

    expect(mockCreate).toHaveBeenCalledWith(dto);
  });
});
