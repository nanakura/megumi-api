import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ChatService } from './chat.service';
import OpenAI from 'openai';

// Mock ConfigService
const mockConfigService = {
  get: jest.fn((key: string) => {
    if (key === 'OPENAI_API_KEY') return 'test-api-key';
    if (key === 'OPENAI_BASE_URL') return 'https://api.openai.com/v1';
    return null;
  }),
};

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
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let openai: OpenAI;

  beforeEach(async () => {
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
    // Access the private openai property for testing purposes if needed,
    // or spy on the mock implementation directly.
    // However, since we mocked the class constructor, we can access the mock instance.
    // But here 'service['openai']' gives us the instance attached to the service.
    openai = service['openai'];
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should call openai.chat.completions.create with correct parameters', async () => {
    const createChatDto: any = {
        messages: [{ role: 'user', content: 'Hello' }],
        model: 'gpt-3.5-turbo',
    };

    await service.create(createChatDto);

    expect(service['openai'].chat.completions.create).toHaveBeenCalledWith({
      ...createChatDto,
      stream: true,
    });
  });
});
