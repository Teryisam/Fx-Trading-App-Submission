import { Test, TestingModule } from '@nestjs/testing';
import { FxController } from './fx.controller';
import { FxService } from './fx.service';

describe('FxController', () => {
  let controller: FxController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FxController],
      providers: [{ provide: FxService, useValue: { getRates: jest.fn() } }],
    }).compile();

    controller = module.get<FxController>(FxController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
