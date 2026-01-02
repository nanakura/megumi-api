import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ChatService } from './chat.service';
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
    // Access the private openai property using 'any' casting or define a getter in service for testing
    // Since we mocked the class, we can just get the instance from the mock
    // specific instance can be retrieved if we saved it, but here we can just assume standard mock behavior
    // or access via service['openai']
    openai = service['openai'];
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should call openai.chat.completions.create with correct parameters', async () => {
    const createChatDto = {
      messages: [{ role: 'user', content: 'Hello' }],
      model: 'gpt-3.5-turbo',
    } as any;

    const expectedResponse = {
      choices: [{ message: { content: 'Hi there!' } }],
    };

    (openai.chat.completions.create as jest.Mock).mockResolvedValue(expectedResponse);

    const result = await service.create(createChatDto);

    expect(openai.chat.completions.create).toHaveBeenCalledWith(createChatDto);
    expect(result).toEqual(expectedResponse);
  });
});
