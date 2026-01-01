import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';

describe('ChatController', () => {
  let controller: ChatController;
  let chatService: ChatService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChatController],
      providers: [
        {
          provide: ChatService,
          useValue: {
            create: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ChatController>(ChatController);
    chatService = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should handle non-streaming response', async () => {
    const createChatDto: any = { messages: [], model: 'gpt-3.5-turbo' };
    const result = { id: 'chatcmpl-123', object: 'chat.completion', created: 123, model: 'gpt-3.5-turbo', choices: [] };

    (chatService.create as jest.Mock).mockResolvedValue(result);

    const res = {
      json: jest.fn(),
      status: jest.fn().mockReturnThis(),
    } as unknown as Response;

    await controller.create(createChatDto, res);

    expect(chatService.create).toHaveBeenCalledWith(createChatDto);
    expect(res.json).toHaveBeenCalledWith(result);
  });

  it('should handle streaming response', async () => {
    const createChatDto: any = { messages: [], model: 'gpt-3.5-turbo', stream: true };
    const chunk = { id: 'chatcmpl-123', object: 'chat.completion.chunk', created: 123, model: 'gpt-3.5-turbo', choices: [] };

    async function* mockStream() {
      yield chunk;
    }

    (chatService.create as jest.Mock).mockResolvedValue(mockStream());

    const res = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
      status: jest.fn().mockReturnThis(),
    } as unknown as Response;

    await controller.create(createChatDto, res);

    expect(chatService.create).toHaveBeenCalledWith(createChatDto);
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
    expect(res.write).toHaveBeenCalledWith(`data: ${JSON.stringify(chunk)}\n\n`);
    expect(res.end).toHaveBeenCalled();
  });
});
