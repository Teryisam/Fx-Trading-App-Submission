// app.module.ts
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { WalletModule } from './wallet/wallet.module';
import { TransactionModule } from './transaction/transaction.module';
import { FxModule } from './fx/fx.module';
import { Module } from '@nestjs/common';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { RedisModule } from './redis/redis.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    ThrottlerModule.forRoot({
      throttlers: [{
        limit: 20,
        ttl: 60,
      }],
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const type = (config.get('DB_TYPE') as string) || 'postgres';
        const isSqlite = type === 'sqlite';
        const options: any = {
          type: type as any,
          autoLoadEntities: true,
          synchronize: config.get('DB_SYNC') === 'true',
          migrationsRun: true,
          migrations: ['dist/migrations/*{.ts,.js}'],
        };

        if (isSqlite) {
          options.database = ':memory:';
        } else {
          options.host = config.get('DB_HOST');
          options.port = Number(config.get('DB_PORT')) || 5432;
          options.username = config.get('DB_USER');
          options.password = config.get('DB_PASS');
          options.database = config.get('DB_NAME');
        }

        return options;
      },
    }),

    RedisModule,
    AuthModule,
    UserModule,
    WalletModule,
    TransactionModule,
    FxModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
