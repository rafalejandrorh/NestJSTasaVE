import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RatesService } from './rates.service';
import { RatesController } from './rates.controller';
import { Rate, RateSchema } from './schemas/rate.schema';
import { ConfigService } from '../config/config.service';
import { BcvScraper } from './adapters/bcv.scraper';
import { BinanceP2PClient } from './adapters/binance.p2p.client';
import { RatesScheduler } from './rates.scheduler';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Rate.name, schema: RateSchema }]),
  ],
  controllers: [RatesController],
  providers: [RatesService, ConfigService, BcvScraper, BinanceP2PClient, RatesScheduler],
})
export class RatesModule {}
