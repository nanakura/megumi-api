import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { Response } from 'express';

describe('ChatController', () => {
  let controller: ChatController;
  let service: ChatService;

  const mockChatService = {
    create: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChatController],
      providers: [
        {
          provide: ChatService,
          useValue: mockChatService,
        },
      ],
    }).compile();

    controller = module.get<ChatController>(ChatController);
    service = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return result from service for non-streaming request', async () => {
    const result = { choices: [] };
    mockChatService.create.mockResolvedValue(result);

    const dto: any = { messages: [], model: 'gpt-3.5-turbo', stream: false };
    const res = {
      json: jest.fn(),
    } as unknown as Response;

    await controller.create(dto, res);

    expect(service.create).toHaveBeenCalledWith(dto);
    expect(res.json).toHaveBeenCalledWith(result);
  });

  it('should handle streaming request', async () => {
    const asyncIterator = {
      [Symbol.asyncIterator]() {
        let i = 0;
        return {
          next() {
            if (i < 2) {
              i++;
              return Promise.resolve({ value: { choices: [{ delta: { content: 'test' } }] }, done: false });
            }
            return Promise.resolve({ done: true });
          }
        };
      }
    };

    mockChatService.create.mockResolvedValue(asyncIterator);

    const dto: any = { messages: [], model: 'gpt-3.5-turbo', stream: true };
    const res = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    } as unknown as Response;

    await controller.create(dto, res);

    expect(service.create).toHaveBeenCalledWith(dto);
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
    // We expect writes to happen (implementation detail: iterating async generator)
    // Checking exact calls might be tricky due to loop, but we can check if it was called.
    expect(res.write).toHaveBeenCalled();
    expect(res.end).toHaveBeenCalled();
  });
});
