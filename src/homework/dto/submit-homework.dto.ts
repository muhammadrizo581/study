import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsUrl } from 'class-validator';

export class SubmitHomeworkDto {
  @ApiProperty({ required: false, example: 'https://example.com/homework.zip' })
  @IsString()
  @IsUrl()
  @IsOptional()
  fileUrl?: string;

  @ApiProperty({ required: false, example: 'Vazifani bajarib, GitHub ga joylashtirdim' })
  @IsString()
  @IsOptional()
  comment?: string;
}