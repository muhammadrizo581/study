import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsUUID } from 'class-validator';

export class CreateHomeworkDto {
  @ApiProperty({ example: 'HTML vazifa' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'HTML teglaridan foydalanib oddiy web sahifa yarating' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 'uuid-lesson-id' })
  @IsUUID()
  @IsNotEmpty()
  lessonId: string;
}