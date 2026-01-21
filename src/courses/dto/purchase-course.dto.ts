import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, Min } from 'class-validator';
import { PaidVia } from '@prisma/client';

export class PurchaseCourseDto {
  @ApiProperty({ enum: PaidVia, example: PaidVia.PAYME })
  @IsEnum(PaidVia)
  @IsNotEmpty()
  paidVia: PaidVia;

  @ApiProperty({ required: false, example: 500000 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  amount?: number;
}