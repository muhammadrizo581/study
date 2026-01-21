import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsNumber, IsInt, IsEnum, IsOptional, Min } from 'class-validator';
import { CourseLevel } from '@prisma/client';

export class CreateCourseDto {
  @ApiProperty({ example: 'Full-Stack Web Development' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Learn web development from scratch' })
  @IsString()
  @IsNotEmpty()
  about: string;

  @ApiProperty({ example: 500000 })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty({ example: 'https://example.com/banner.jpg' })
  @IsString()
  @IsNotEmpty()
  banner: string;

  @ApiProperty({ required: false, example: 'https://example.com/intro.mp4' })
  @IsString()
  @IsOptional()
  introVideo?: string;

  @ApiProperty({ enum: CourseLevel, example: CourseLevel.BEGINNER })
  @IsEnum(CourseLevel)
  level: CourseLevel;

  @ApiProperty({ example: 1 })
  @IsInt()
  categoryId: number;
}