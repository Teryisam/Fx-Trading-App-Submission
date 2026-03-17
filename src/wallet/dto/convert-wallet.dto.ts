import { IsNumber, IsPositive, IsString } from 'class-validator';

export class ConvertWalletDto {
  @IsString()
  fromCurrency: string;

  @IsString()
  toCurrency: string;

  @IsNumber()
  @IsPositive()
  amount: number;
}
