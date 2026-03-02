import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export enum Currency {
  USD_BCV = 'USD_BCV',
  EUR_BCV = 'EUR_BCV',
  USDT_P2P = 'USDT_P2P',
}

@Schema({ timestamps: true })
export class Rate {
  @Prop({ required: true, enum: Currency })
  currency!: Currency;

  @Prop({ required: true })
  value!: number;

  @Prop({ required: true })
  source!: string;

  @Prop({ required: true })
  fetchedAt!: Date;

  @Prop({ type: Object })
  trend?: {
    delta: number;
    direction: 'up' | 'down' | 'flat';
  };

  @Prop({ type: Object })
  meta?: Record<string, any>;
}

export type RateDocument = HydratedDocument<Rate>;

export const RateSchema = SchemaFactory.createForClass(Rate);

RateSchema.index({ currency: 1, fetchedAt: -1 });
