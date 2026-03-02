import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { RatesService } from './rates.service';

@Injectable()
export class RatesScheduler {
  private readonly logger = new Logger(RatesScheduler.name);
  private readonly cronExpression = process.env.CRON_EXPR || '*/10 * * * *';

  constructor(private readonly ratesService: RatesService) {}

  @Cron(process.env.CRON_EXPR || '*/10 * * * *')
  async handleCron() {
    try {
      await this.ratesService.refreshFromSources();
    } catch (error) {
      this.logger.error(`Cron refresh failed (expr ${this.cronExpression})`, error as Error);
    }
  }
}
