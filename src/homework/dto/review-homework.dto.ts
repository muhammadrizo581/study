import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { HomeworkSubStatus } from '@prisma/client';

export class ReviewHomeworkDto {
  @ApiProperty({ enum: HomeworkSubStatus, example: HomeworkSubStatus.APPROVED })
  @IsEnum(HomeworkSubStatus)
  @IsNotEmpty()
  status: HomeworkSubStatus;
}