import { Test, TestingModule } from '@nestjs/testing';
import { FxService } from './fx.service';
import { HttpService } from '@nestjs/axios';

describe('FxService', () => {
  let service: FxService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FxService,
        { provide: HttpService, useValue: { get: jest.fn() } },
        { provide: 'REDIS_CLIENT', useValue: { get: jest.fn(), set: jest.fn() } },
      ],
    }).compile();

    service = module.get<FxService>(FxService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
