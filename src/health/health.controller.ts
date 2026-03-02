import { Controller, Get } from '@nestjs/common';
import { Connection } from 'mongoose';
import { InjectConnection } from '@nestjs/mongoose';
import { SetMetadata } from '@nestjs/common';

export const Public = () => SetMetadata('isPublic', true);

@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get()
  @Public()
  getHealth() {
    const mongoState = this.connection.readyState;
    return {
      status: 'ok',
      mongo: mongoState === 1 ? 'up' : 'down',
    };
  }
}
