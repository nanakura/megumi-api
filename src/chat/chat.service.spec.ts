import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import OpenAI from 'openai';
import { ChatService } from './chat.service';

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
  let openaiMock: any;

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
    openaiMock = (service as any).openai;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should call openai.chat.completions.create with dto', async () => {
    const dto: any = { messages: [], model: 'gpt-3.5-turbo' };
    const expectedResponse = { id: 'test-id' };
    openaiMock.chat.completions.create.mockResolvedValue(expectedResponse);

    const result = await service.create(dto);

    expect(openaiMock.chat.completions.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(expectedResponse);
  });
});
