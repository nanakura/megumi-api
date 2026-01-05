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

    controller = module.get<ChatController>(ChatController);
    chatService = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should return a response when not streaming', async () => {
      const dto: any = { messages: [], model: 'gpt-3.5-turbo', stream: false };
      const expectedResponse = { id: 'test-id', choices: [] };
      jest.spyOn(chatService, 'create').mockResolvedValue(expectedResponse as any);

      const res: Partial<Response> = {
        json: jest.fn(),
        status: jest.fn().mockReturnThis(),
      };

      await controller.create(dto, res as Response);

      expect(chatService.create).toHaveBeenCalledWith(dto);
      expect(res.json).toHaveBeenCalledWith(expectedResponse);
    });

    it('should handle streaming response', async () => {
        const dto: any = { messages: [], model: 'gpt-3.5-turbo', stream: true };
        const chunks = [{ id: '1' }, { id: '2' }];

        async function* streamGenerator() {
          for (const chunk of chunks) {
            yield chunk;
          }
        }

        jest.spyOn(chatService, 'create').mockResolvedValue(streamGenerator() as any);

        const res: Partial<Response> = {
          setHeader: jest.fn(),
          write: jest.fn(),
          end: jest.fn(),
        };

        await controller.create(dto, res as Response);

        expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
        expect(res.write).toHaveBeenCalledTimes(chunks.length);
        expect(res.end).toHaveBeenCalled();
    });

    it('should handle errors', async () => {
        const dto: any = { messages: [], model: 'gpt-3.5-turbo' };
        const error = { status: 400, message: 'Bad Request' };
        jest.spyOn(chatService, 'create').mockRejectedValue(error);

        const res: Partial<Response> = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };

        await controller.create(dto, res as Response);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith(error);
    });

    it('should handle errors without status', async () => {
        const dto: any = { messages: [], model: 'gpt-3.5-turbo' };
        const error = { message: 'Unknown Error' };
        jest.spyOn(chatService, 'create').mockRejectedValue(error);

        const res: Partial<Response> = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };

        await controller.create(dto, res as Response);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ message: 'Internal Server Error' });
    });
  });
});
