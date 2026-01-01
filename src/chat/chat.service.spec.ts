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
    constructor(public options: any) {}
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
            get: jest.fn((key: string) => {
              if (key === 'OPENAI_API_KEY') return 'test-api-key';
              if (key === 'OPENAI_BASE_URL') return 'test-base-url';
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

  it('should call openai.chat.completions.create with correct parameters', async () => {
    const createChatDto: any = { messages: [], model: 'gpt-3.5-turbo' };
    const expectedResult = { id: 'test', choices: [] };

    // Access the mocked OpenAI instance from the service
    // Note: Since 'openai' is private, we can cast service to any or access it if we made it public or used a getter.
    // However, since we are mocking the module 'openai', we can check if the mocked class method was called if we had reference to the instance,
    // or we can just spy on the instance created inside the service if we can access it.
    // The easiest way given the structure is to trust the mock implementation.

    // Actually, we can't easily get the instance unless we exported the mock or stored it.
    // A better approach with Jest and class mocks is to use the automatic mock or manual mock.
    // Here we manually mocked the class return.

    // Let's rely on the return value of service.create() which calls the inner openai.

    // We need to get the mock instance of OpenAI that was created.
    // Since jest.mock works on module level, the new OpenAI() inside service will use our mock.

    // We can spy on the method of the instance.
    // But we don't have the instance reference easily.
    // Let's spy on the prototype? No, it's a class return from the mock factory.

    // Let's modify the mock to be more inspectable or just verify the result if we mock the return.

    // Let's refine the test strategy.

    const openaiInstance = (service as any).openai;
    (openaiInstance.chat.completions.create as jest.Mock).mockResolvedValue(expectedResult);

    const result = await service.create(createChatDto);
    expect(result).toEqual(expectedResult);
    expect(openaiInstance.chat.completions.create).toHaveBeenCalledWith(createChatDto);
  });
});
