import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ChatService } from './chat.service';
import OpenAI from 'openai';
import { CreateChatDto } from './dto/create-chat.dto';

// Mock OpenAI class
jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: jest.fn(),
      },
    },
  }));
});

describe('ChatService', () => {
  let service: ChatService;
  let openaiMock: any;

  beforeEach(async () => {
    // Clear mocks before each test
    (OpenAI as unknown as jest.Mock).mockClear();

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
    // Get the instance of the mock that was created inside the service
    openaiMock = (service as any).openai;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
    expect(OpenAI).toHaveBeenCalledWith({
      apiKey: 'test-key',
      baseURL: 'http://test-url',
    });
  });

  it('should call openai.chat.completions.create', async () => {
    const createChatDto: CreateChatDto = { messages: [{ role: 'user', content: 'hello' }], model: 'gpt-3.5-turbo' };
    const expectedResponse = { id: 'chatcmpl-123', choices: [] };

    openaiMock.chat.completions.create.mockResolvedValue(expectedResponse);

    const result = await service.create(createChatDto);

    expect(openaiMock.chat.completions.create).toHaveBeenCalledWith(createChatDto);
    expect(result).toEqual(expectedResponse);
  });
});
