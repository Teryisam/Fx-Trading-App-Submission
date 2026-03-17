import { Entity, PrimaryGeneratedColumn, ManyToOne, Column } from 'typeorm';
import { Wallet } from './wallet.entity';

@Entity()
export class WalletBalance {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Wallet, (wallet) => wallet.balances, { onDelete: 'CASCADE' })
  wallet: Wallet;

  @Column()
  currency: string; // NGN, USD, EUR

  @Column({ type: 'decimal', precision: 18, scale: 2, default: 0 })
  balance: number;
}
