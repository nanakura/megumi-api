import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';

describe('ChatService', () => {
  let service: ChatService;

  const mockConfigService = {
    get: jest.fn((key: string) => {
      if (key === 'OPENAI_API_KEY') return 'test-key';
      if (key === 'OPENAI_BASE_URL') return 'http://test-url';
      return null;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should call openai.chat.completions.create', async () => {
    const createChatDto: CreateChatDto = {
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello' }],
    };

    const mockCreate = jest.fn().mockResolvedValue({ choices: [] });
    (service as any).openai = {
      chat: {
        completions: {
          create: mockCreate,
        },
      },
    };

    await service.create(createChatDto);
    expect(mockCreate).toHaveBeenCalledWith(createChatDto);
  });
});
