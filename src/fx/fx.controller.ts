import { Controller, Get, Query } from '@nestjs/common';
import { FxService } from './fx.service';

@Controller('fx')
export class FxController {
  constructor(private readonly fxService: FxService) {}

  @Get('rates')
  async getRates(@Query('base') base = 'NGN') {
    return { base: base.toUpperCase(), rates: await this.fxService.getRates(base) };
  }
}

