import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { ChatService } from './chat.service';

// Mock OpenAI
jest.mock('openai', () => {
  return class OpenAI {
    chat = {
      completions: {
        create: jest.fn(),
      },
    };
    constructor() {}
  };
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
    // Access the private openai instance if needed, or spy on the prototype methods if accessible
    // Since we mocked the class, we can inspect calls on the instance created inside the service
    // However, capturing the instance created inside is tricky without dependency injection of the client wrapper.
    // But since jest.mock hoists, the OpenAI import is the mocked constructor.
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should call openai.chat.completions.create', async () => {
    // We need to get the instance of OpenAI that was created in the service constructor
    // Since we can't easily access the private property, we can spy on the method of the mocked class prototype
    // or we can just check if the service.create calls the method.

    // Let's rely on the fact that `service['openai']` holds the instance.
    const openaiInstance = service['openai'];
    const createSpy = openaiInstance.chat.completions.create as jest.Mock;
    createSpy.mockResolvedValue({ choices: [] });

    const dto: any = { messages: [], model: 'gpt-3.5-turbo' };
    await service.create(dto);

    expect(createSpy).toHaveBeenCalledWith(dto);
  });
});
