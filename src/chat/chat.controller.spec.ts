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

  it('should call service.create and return result', async () => {
    const createChatDto: any = { messages: [{ role: 'user', content: 'hello' }] };
    const expectedResult = { some: 'response' };
    (chatService.create as jest.Mock).mockResolvedValue(expectedResult);

    const res: Partial<Response> = {
      json: jest.fn(),
    };

    await controller.create(createChatDto, res as Response);
    expect(chatService.create).toHaveBeenCalledWith(createChatDto);
    expect(res.json).toHaveBeenCalledWith(expectedResult);
  });
});
