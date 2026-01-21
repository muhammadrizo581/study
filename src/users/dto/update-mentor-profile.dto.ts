import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt, Min } from 'class-validator';

export class UpdateMentorProfileDto {
  @ApiProperty({ required: false, example: 'Full-stack developer with 5 years experience' })
  @IsString()
  @IsOptional()
  about?: string;

  @ApiProperty({ required: false, example: 'Senior Software Engineer' })
  @IsString()
  @IsOptional()
  job?: string;

  @ApiProperty({ required: false, example: 5 })
  @IsInt()
  @Min(0)
  @IsOptional()
  experience?: number;

  @ApiProperty({ required: false, example: '@johndoe' })
  @IsString()
  @IsOptional()
  telegram?: string;

  @ApiProperty({ required: false, example: '@johndoe_insta' })
  @IsString()
  @IsOptional()
  instagram?: string;

  @ApiProperty({ required: false, example: 'john-doe' })
  @IsString()
  @IsOptional()
  linkedin?: string;

  @ApiProperty({ required: false, example: 'johndoe' })
  @IsString()
  @IsOptional()
  facebook?: string;

  @ApiProperty({ required: false, example: 'johndoe' })
  @IsString()
  @IsOptional()
  github?: string;

  @ApiProperty({ required: false, example: 'https://johndoe.dev' })
  @IsString()
  @IsOptional()
  website?: string;
}