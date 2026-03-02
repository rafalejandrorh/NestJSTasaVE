import { IsEnum, IsNumber, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { Currency } from '../schemas/rate.schema';

export class ConvertDto {
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @Min(0)
  amount!: number;

  @IsEnum(Currency)
  from!: Currency;

  @IsEnum(Currency)
  to!: Currency;
}
