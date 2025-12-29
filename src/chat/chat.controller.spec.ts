import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { CreateChatDto } from './dto/create-chat.dto';
import { Response } from 'express';

describe('ChatController', () => {
  let controller: ChatController;
  let service: ChatService;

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
    service = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should handle non-streaming request', async () => {
    const dto: CreateChatDto = {
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello' }],
    };
    const mockResponse = { id: 'test', choices: [] };
    (service.create as jest.Mock).mockResolvedValue(mockResponse);

    const res = {
      json: jest.fn(),
      status: jest.fn().mockReturnThis(),
    } as unknown as Response;

    await controller.create(dto, res);

    expect(service.create).toHaveBeenCalledWith(dto);
    expect(res.json).toHaveBeenCalledWith(mockResponse);
  });

  it('should handle streaming request', async () => {
    const dto: CreateChatDto = {
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello' }],
      stream: true,
    };

    // Async generator for streaming response
    async function* mockStream() {
      yield { id: 'chunk1' };
      yield { id: 'chunk2' };
    }

    (service.create as jest.Mock).mockResolvedValue(mockStream());

    const res = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
      status: jest.fn().mockReturnThis(),
    } as unknown as Response;

    await controller.create(dto, res);

    expect(service.create).toHaveBeenCalledWith(dto);
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
    expect(res.write).toHaveBeenCalledTimes(2);
    expect(res.end).toHaveBeenCalled();
  });

  it('should handle errors', async () => {
    const dto: CreateChatDto = {
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: 'Hello' }],
      };
      const error = { status: 400, message: 'Bad Request' };
      (service.create as jest.Mock).mockRejectedValue(error);

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      } as unknown as Response;

      await controller.create(dto, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(error);
  });

  it('should handle unknown errors', async () => {
    const dto: CreateChatDto = {
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: 'Hello' }],
      };
      const error = { message: 'Internal Server Error' };
      (service.create as jest.Mock).mockRejectedValue(error);

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      } as unknown as Response;

      await controller.create(dto, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith(error);
  });
});
