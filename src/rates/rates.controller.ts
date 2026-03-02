import { Controller, Get, Query } from '@nestjs/common';
import { RatesService } from './rates.service';
import { GetHistoryDto } from './dto/history-query.dto';
import { ConvertDto } from './dto/convert-rate.dto';

@Controller({ path: 'rates', version: '1' })
export class RatesController {
  constructor(private readonly ratesService: RatesService) {}

  @Get()
  getLatest() {
    return this.ratesService.getLatest();
  }

  @Get('history')
  getHistory(@Query() dto: GetHistoryDto) {
    return this.ratesService.getHistory(dto);
  }

  @Get('convert')
  convert(@Query() dto: ConvertDto) {
    return this.ratesService.convert(dto);
  }
}
