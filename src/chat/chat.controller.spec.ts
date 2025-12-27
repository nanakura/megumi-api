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

  it('should return result for non-streaming request', async () => {
    const dto: any = { model: 'gpt-3.5-turbo', messages: [], stream: false };
    const expectedResult = { choices: [] };
    mockChatService.create.mockResolvedValue(expectedResult);

    const res = {
      json: jest.fn(),
    } as unknown as Response;

    await controller.create(dto, res);

    expect(service.create).toHaveBeenCalledWith(dto);
    expect(res.json).toHaveBeenCalledWith(expectedResult);
  });

  it('should handle streaming request', async () => {
    const dto: any = { model: 'gpt-3.5-turbo', messages: [], stream: true };
    const chunk1 = { choices: [{ delta: { content: 'Hello' } }] };
    const chunk2 = { choices: [{ delta: { content: ' World' } }] };

    // Mock async iterator
    const asyncIterator = {
      async *[Symbol.asyncIterator]() {
        yield chunk1;
        yield chunk2;
      }
    };

    mockChatService.create.mockResolvedValue(asyncIterator);

    const res = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    } as unknown as Response;

    await controller.create(dto, res);

    expect(service.create).toHaveBeenCalledWith(dto);
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
    expect(res.write).toHaveBeenCalledWith(`data: ${JSON.stringify(chunk1)}\n\n`);
    expect(res.write).toHaveBeenCalledWith(`data: ${JSON.stringify(chunk2)}\n\n`);
    expect(res.end).toHaveBeenCalled();
  });

  it('should handle errors', async () => {
    const dto: any = { model: 'gpt-3.5-turbo', messages: [] };
    const error = { status: 400, message: 'Bad Request' };
    mockChatService.create.mockRejectedValue(error);

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    } as unknown as Response;

    await controller.create(dto, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(error);
  });
});
