import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { HomeworkService } from './homework.service';
import { CreateHomeworkDto } from './dto/create-homework.dto';
import { UpdateHomeworkDto } from './dto/update-homework.dto';
import { SubmitHomeworkDto } from './dto/submit-homework.dto';
import { ReviewHomeworkDto } from './dto/review-homework.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Homework')
@Controller('homework')
@UseGuards(JwtAuthGuard, RolesGuard)
export class HomeworkController {
  constructor(private readonly homeworkService: HomeworkService) {}

  @Post()
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Uy vazifa yaratish (MENTOR, ADMIN)' })
  @ApiResponse({ status: 201, description: 'Vazifa muvaffaqiyatli yaratildi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Dars topilmadi' })
  create(
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
    @Body() createHomeworkDto: CreateHomeworkDto,
  ) {
    return this.homeworkService.create(userId, role, createHomeworkDto);
  }

  @Get('lesson/:lessonId')
  @Public()
  @ApiOperation({ summary: 'Dars bo\'yicha barcha vazifalarni olish' })
  @ApiParam({ name: 'lessonId', type: 'string', description: 'Dars UUID' })
  @ApiResponse({ status: 200, description: 'Vazifalar ro\'yxati' })
  @ApiResponse({ status: 404, description: 'Dars topilmadi' })
  findAllByLesson(@Param('lessonId') lessonId: string) {
    return this.homeworkService.findAllByLesson(lessonId);
  }

  @Get('my-submissions')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mening topshiriqlarim' })
  @ApiResponse({ status: 200, description: 'Topshiriqlar ro\'yxati' })
  getMySubmissions(@GetUser('id') userId: number) {
    return this.homeworkService.getMySubmissions(userId);
  }

  @Get('submissions')
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Barcha topshiriqlar (MENTOR, ADMIN)' })
  @ApiQuery({ name: 'courseId', required: false, type: 'string' })
  @ApiResponse({ status: 200, description: 'Topshiriqlar ro\'yxati' })
  getAllSubmissions(
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
    @Query('courseId') courseId?: string,
  ) {
    return this.homeworkService.getAllSubmissions(userId, role, courseId);
  }

  @Get('submissions/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Topshiriqni ID orqali olish' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiResponse({ status: 200, description: 'Topshiriq topildi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Topshiriq topilmadi' })
  getSubmission(
    @Param('id', ParseIntPipe) id: number,
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
  ) {
    return this.homeworkService.getSubmission(id, userId, role);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Vazifani ID orqali olish' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiResponse({ status: 200, description: 'Vazifa topildi' })
  @ApiResponse({ status: 404, description: 'Vazifa topilmadi' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.homeworkService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Vazifani yangilash (MENTOR, ADMIN)' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiResponse({ status: 200, description: 'Vazifa muvaffaqiyatli yangilandi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Vazifa topilmadi' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
    @Body() updateHomeworkDto: UpdateHomeworkDto,
  ) {
    return this.homeworkService.update(id, userId, role, updateHomeworkDto);
  }

  @Delete(':id')
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Vazifani o\'chirish (MENTOR, ADMIN)' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiResponse({ status: 200, description: 'Vazifa muvaffaqiyatli o\'chirildi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Vazifa topilmadi' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
  ) {
    return this.homeworkService.remove(id, userId, role);
  }

  @Post(':id/submit')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Vazifa topshirish' })
  @ApiParam({ name: 'id', type: 'number', description: 'Homework ID' })
  @ApiResponse({ status: 201, description: 'Vazifa muvaffaqiyatli topshirildi' })
  @ApiResponse({ status: 403, description: 'Kursga kirish huquqi yo\'q' })
  @ApiResponse({ status: 404, description: 'Vazifa topilmadi' })
  submitHomework(
    @Param('id', ParseIntPipe) id: number,
    @GetUser('id') userId: number,
    @Body() submitHomeworkDto: SubmitHomeworkDto,
  ) {
    return this.homeworkService.submitHomework(id, userId, submitHomeworkDto);
  }

  @Patch('submissions/:id/review')
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Topshiriqni tekshirish (MENTOR, ADMIN)' })
  @ApiParam({ name: 'id', type: 'number', description: 'Submission ID' })
  @ApiResponse({ status: 200, description: 'Topshiriq muvaffaqiyatli tekshirildi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Topshiriq topilmadi' })
  reviewSubmission(
    @Param('id', ParseIntPipe) id: number,
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
    @Body() reviewHomeworkDto: ReviewHomeworkDto,
  ) {
    return this.homeworkService.reviewSubmission(id, userId, role, reviewHomeworkDto);
  }
}