import { PartialType } from '@nestjs/swagger';
import { CreateLessonGroupDto } from './create-lesson-group.dto';
import { OmitType } from '@nestjs/swagger';

export class UpdateLessonGroupDto extends PartialType(
  OmitType(CreateLessonGroupDto, ['courseId'] as const),
) {}