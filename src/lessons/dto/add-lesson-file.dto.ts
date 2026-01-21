import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class AddLessonFileDto {
  @ApiProperty({ example: 'https://example.com/file.pdf' })
  @IsString()
  @IsNotEmpty()
  file: string;

  @ApiProperty({ required: false, example: 'Dars uchun qo\'shimcha materiallar' })
  @IsString()
  @IsOptional()
  note?: string;
}