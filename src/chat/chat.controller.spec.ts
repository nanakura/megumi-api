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

  const mockResponse = () => {
    const res: any = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    res.write = jest.fn();
    res.end = jest.fn();
    res.setHeader = jest.fn();
    return res;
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

  it('should return a normal response when stream is false', async () => {
    const createChatDto = {
      messages: [{ role: 'user', content: 'Hello' }],
      model: 'gpt-3.5-turbo',
      stream: false,
    } as any;

    const expectedResponse = {
      choices: [{ message: { content: 'Hi there!' } }],
    };

    mockChatService.create.mockResolvedValue(expectedResponse);

    const res = mockResponse();
    await controller.create(createChatDto, res);

    expect(service.create).toHaveBeenCalledWith(createChatDto);
    expect(res.json).toHaveBeenCalledWith(expectedResponse);
  });

  it('should handle streaming response', async () => {
    const createChatDto = {
      messages: [{ role: 'user', content: 'Hello' }],
      model: 'gpt-3.5-turbo',
      stream: true,
    } as any;

    const asyncIterable = {
      async *[Symbol.asyncIterator]() {
        yield { id: '1', choices: [{ delta: { content: 'Hi' } }] };
        yield { id: '2', choices: [{ delta: { content: '!' } }] };
      },
    };

    mockChatService.create.mockResolvedValue(asyncIterable);

    const res = mockResponse();
    await controller.create(createChatDto, res);

    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
    expect(res.write).toHaveBeenCalledWith('data: {"id":"1","choices":[{"delta":{"content":"Hi"}}]}\n\n');
    expect(res.write).toHaveBeenCalledWith('data: {"id":"2","choices":[{"delta":{"content":"!"}}]}\n\n');
    expect(res.write).toHaveBeenCalledWith('data: [DONE]\n\n');
    expect(res.end).toHaveBeenCalled();
  });

  it('should handle errors', async () => {
    const createChatDto = {
        messages: [{ role: 'user', content: 'Hello' }],
        model: 'gpt-3.5-turbo',
    } as any;

    const error = { status: 400, message: 'Bad Request' };
    mockChatService.create.mockRejectedValue(error);

    const res = mockResponse();
    await controller.create(createChatDto, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(error);
  });

  it('should default to 500 if error status is missing', async () => {
    const createChatDto = {
        messages: [{ role: 'user', content: 'Hello' }],
        model: 'gpt-3.5-turbo',
    } as any;

    const error = { message: 'Something went wrong' };
    mockChatService.create.mockRejectedValue(error);

    const res = mockResponse();
    await controller.create(createChatDto, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: 'Internal Server Error' });
  });
});
