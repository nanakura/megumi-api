import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';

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

  it('should call service.create', async () => {
    const dto: CreateChatDto = { messages: [], model: 'gpt-3.5-turbo' };
    const res = {
      json: jest.fn(),
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    } as any;

    (chatService.create as jest.Mock).mockResolvedValue({ choices: [] });

    await controller.create(dto, res);

    expect(chatService.create).toHaveBeenCalledWith(dto);
    expect(res.json).toHaveBeenCalled();
  });

  it('should handle streaming', async () => {
    const dto: CreateChatDto = {
      messages: [],
      model: 'gpt-3.5-turbo',
      stream: true,
    };
    const res = {
      json: jest.fn(),
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    } as any;

    async function* mockStream() {
      yield { id: '1', choices: [] };
    }

    (chatService.create as jest.Mock).mockResolvedValue(mockStream());

    await controller.create(dto, res);

    expect(chatService.create).toHaveBeenCalledWith(dto);
    expect(res.setHeader).toHaveBeenCalledWith(
      'Content-Type',
      'text/event-stream',
    );
    expect(res.write).toHaveBeenCalled();
    expect(res.end).toHaveBeenCalled();
  });
});
