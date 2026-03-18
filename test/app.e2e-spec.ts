import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('FX Trading App (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    process.env.DB_TYPE = 'sqlite';
    process.env.DB_SYNC = 'true';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('register, verify, login, fund, convert, transactions', async () => {
    const email = `user${Date.now()}@example.com`;
    const password = 'Abcd1234!';

    const registerResp = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password })
      .expect(201);

    expect(registerResp.body).toHaveProperty('otp');
    const otp = registerResp.body.otp;

    const verifyResp = await request(app.getHttpServer())
      .post('/auth/verify')
      .send({ email, otp })
      .expect(201);

    expect(verifyResp.body).toHaveProperty('token');
    const token = verifyResp.body.token;

    await request(app.getHttpServer())
      .post('/wallet/fund')
      .set('Authorization', `Bearer ${token}`)
      .send({ currency: 'NGN', amount: 10000 })
      .expect(201);

    await request(app.getHttpServer())
      .post('/wallet/convert')
      .set('Authorization', `Bearer ${token}`)
      .send({ fromCurrency: 'NGN', toCurrency: 'USD', amount: 1000 })
      .expect(201);

    const txResp = await request(app.getHttpServer())
      .get('/transactions')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(Array.isArray(txResp.body)).toBe(true);
    expect(txResp.body.length).toBeGreaterThanOrEqual(2);
  });
});
