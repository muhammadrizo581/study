import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty } from 'class-validator';

export class MarkLessonViewedDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  @IsNotEmpty()
  viewed: boolean;
}