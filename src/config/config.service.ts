import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';

@Injectable()
export class ConfigService {
  constructor(private readonly configService: NestConfigService) {}

  get mongoUri(): string {
    return this.configService.get<string>('MONGO_URI', 'mongodb://localhost:27017/tasa-ve');
  }

  get apiKey(): string {
    return this.configService.get<string>('API_KEY', '1234567890abcdef');
  }

  get cacheTtlMs(): number {
    return Number(this.configService.get<number>('CACHE_TTL_MS', 60000));
  }

  get cronExpression(): string {
    return this.configService.get<string>('CRON_EXPR', '* * * * *');
  }

  get bcvUrl(): string {
    return this.configService.get<string>('BCV_URL', 'https://www.bcv.org.ve/');
  }

  get binanceP2pUrl(): string {
    return this.configService.get<string>(
      'BINANCE_P2P_URL',
      'https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search',
    );
  }
}
