import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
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
      ],
    }).compile();

    controller = module.get<ChatController>(ChatController);
    chatService = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return a JSON response for non-streaming requests', async () => {
    const createChatDto: any = {
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello' }],
      stream: false,
    };
    const expectedResponse = { id: 'test', choices: [] };
    (chatService.create as jest.Mock).mockResolvedValue(expectedResponse);

    const res: Partial<Response> = {
      json: jest.fn(),
      status: jest.fn().mockReturnThis(),
    };

    await controller.create(createChatDto, res as Response);

    expect(chatService.create).toHaveBeenCalledWith(createChatDto);
    expect(res.json).toHaveBeenCalledWith(expectedResponse);
  });

  it('should handle streaming requests', async () => {
    const createChatDto: any = {
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello' }],
      stream: true,
    };

    async function* asyncGenerator() {
      yield { id: '1', choices: [{ delta: { content: 'Hello' } }] };
      yield { id: '2', choices: [{ delta: { content: ' World' } }] };
    }

    const stream = asyncGenerator();
    (chatService.create as jest.Mock).mockResolvedValue(stream);

    const res: Partial<Response> = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    await controller.create(createChatDto, res as Response);

    expect(chatService.create).toHaveBeenCalledWith(createChatDto);
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
    expect(res.write).toHaveBeenCalledTimes(2);
    expect(res.end).toHaveBeenCalled();
  });
});
