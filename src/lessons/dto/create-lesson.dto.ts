import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsInt } from 'class-validator';

export class CreateLessonDto {
  @ApiProperty({ example: 'HTML asoslari' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Bu darsda HTML teglarini o\'rganamiz' })
  @IsString()
  @IsNotEmpty()
  about: string;

  @ApiProperty({ example: 'https://example.com/video.mp4' })
  @IsString()
  @IsNotEmpty()
  video: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @IsNotEmpty()
  groupId: number;
}