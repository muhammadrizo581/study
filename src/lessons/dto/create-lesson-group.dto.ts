import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsUUID } from 'class-validator';

export class CreateLessonGroupDto {
  @ApiProperty({ example: 'Frontend Basics' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'uuid-course-id' })
  @IsUUID()
  @IsNotEmpty()
  courseId: string;
}