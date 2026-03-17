import { IsEnum, IsNumber, IsPositive, IsString } from 'class-validator';

export class FundWalletDto {
  @IsString()
  currency: string;

  @IsNumber()
  @IsPositive()
  amount: number;
}
