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
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { LessonsService } from './lessons.service';
import { CreateLessonGroupDto } from './dto/create-lesson-group.dto';
import { UpdateLessonGroupDto } from './dto/update-lesson-group.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';
import { AddLessonFileDto } from './dto/add-lesson-file.dto';
import { MarkLessonViewedDto } from './dto/mark-lesson-viewed.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Lessons')
@Controller('lessons')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  // ============== LESSON GROUPS ==============

  @Post('groups')
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Darslar bo\'limini yaratish (MENTOR, ADMIN)' })
  @ApiResponse({ status: 201, description: 'Bo\'lim muvaffaqiyatli yaratildi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Kurs topilmadi' })
  createGroup(
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
    @Body() createLessonGroupDto: CreateLessonGroupDto,
  ) {
    return this.lessonsService.createGroup(userId, role, createLessonGroupDto);
  }

  @Get('groups/course/:courseId')
  @Public()
  @ApiOperation({ summary: 'Kurs bo\'yicha barcha bo\'limlarni olish' })
  @ApiParam({ name: 'courseId', type: 'string', description: 'Kurs UUID' })
  @ApiResponse({ status: 200, description: 'Bo\'limlar ro\'yxati' })
  @ApiResponse({ status: 404, description: 'Kurs topilmadi' })
  findAllGroups(@Param('courseId') courseId: string) {
    return this.lessonsService.findAllGroups(courseId);
  }

  @Get('groups/:id')
  @Public()
  @ApiOperation({ summary: 'Bo\'limni ID orqali olish' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiResponse({ status: 200, description: 'Bo\'lim topildi' })
  @ApiResponse({ status: 404, description: 'Bo\'lim topilmadi' })
  findOneGroup(@Param('id', ParseIntPipe) id: number) {
    return this.lessonsService.findOneGroup(id);
  }

  @Patch('groups/:id')
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bo\'limni yangilash (MENTOR, ADMIN)' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiResponse({ status: 200, description: 'Bo\'lim muvaffaqiyatli yangilandi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Bo\'lim topilmadi' })
  updateGroup(
    @Param('id', ParseIntPipe) id: number,
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
    @Body() updateLessonGroupDto: UpdateLessonGroupDto,
  ) {
    return this.lessonsService.updateGroup(id, userId, role, updateLessonGroupDto);
  }

  @Delete('groups/:id')
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bo\'limni o\'chirish (MENTOR, ADMIN)' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiResponse({ status: 200, description: 'Bo\'lim muvaffaqiyatli o\'chirildi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Bo\'lim topilmadi' })
  removeGroup(
    @Param('id', ParseIntPipe) id: number,
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
  ) {
    return this.lessonsService.removeGroup(id, userId, role);
  }

  // ============== LESSONS ==============

  @Post()
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Dars yaratish (MENTOR, ADMIN)' })
  @ApiResponse({ status: 201, description: 'Dars muvaffaqiyatli yaratildi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Bo\'lim topilmadi' })
  createLesson(
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
    @Body() createLessonDto: CreateLessonDto,
  ) {
    return this.lessonsService.createLesson(userId, role, createLessonDto);
  }

  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Darsni ID orqali olish' })
  @ApiParam({ name: 'id', type: 'string', description: 'Dars UUID' })
  @ApiResponse({ status: 200, description: 'Dars topildi' })
  @ApiResponse({ status: 404, description: 'Dars topilmadi' })
  findOneLesson(
    @Param('id') id: string,
    @GetUser('id') userId: number,
  ) {
    return this.lessonsService.findOneLesson(id, userId);
  }

  @Patch(':id')
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Darsni yangilash (MENTOR, ADMIN)' })
  @ApiParam({ name: 'id', type: 'string', description: 'Dars UUID' })
  @ApiResponse({ status: 200, description: 'Dars muvaffaqiyatli yangilandi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Dars topilmadi' })
  updateLesson(
    @Param('id') id: string,
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
    @Body() updateLessonDto: UpdateLessonDto,
  ) {
    return this.lessonsService.updateLesson(id, userId, role, updateLessonDto);
  }

  @Delete(':id')
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Darsni o\'chirish (MENTOR, ADMIN)' })
  @ApiParam({ name: 'id', type: 'string', description: 'Dars UUID' })
  @ApiResponse({ status: 200, description: 'Dars muvaffaqiyatli o\'chirildi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Dars topilmadi' })
  removeLesson(
    @Param('id') id: string,
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
  ) {
    return this.lessonsService.removeLesson(id, userId, role);
  }

  @Post(':id/view')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Darsni ko\'rilgan deb belgilash' })
  @ApiParam({ name: 'id', type: 'string', description: 'Dars UUID' })
  @ApiResponse({ status: 200, description: 'Dars holati yangilandi' })
  @ApiResponse({ status: 403, description: 'Kursga kirish huquqi yo\'q' })
  @ApiResponse({ status: 404, description: 'Dars topilmadi' })
  markLessonViewed(
    @Param('id') id: string,
    @GetUser('id') userId: number,
    @Body() markLessonViewedDto: MarkLessonViewedDto,
  ) {
    return this.lessonsService.markLessonViewed(id, userId, markLessonViewedDto.viewed);
  }

  // ============== LESSON FILES ==============

  @Post(':id/files')
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Darsga fayl qo\'shish (MENTOR, ADMIN)' })
  @ApiParam({ name: 'id', type: 'string', description: 'Dars UUID' })
  @ApiResponse({ status: 201, description: 'Fayl muvaffaqiyatli qo\'shildi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Dars topilmadi' })
  addLessonFile(
    @Param('id') id: string,
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
    @Body() addLessonFileDto: AddLessonFileDto,
  ) {
    return this.lessonsService.addLessonFile(id, userId, role, addLessonFileDto);
  }

  @Get(':id/files')
  @Public()
  @ApiOperation({ summary: 'Darsning barcha fayllarini olish' })
  @ApiParam({ name: 'id', type: 'string', description: 'Dars UUID' })
  @ApiResponse({ status: 200, description: 'Fayllar ro\'yxati' })
  @ApiResponse({ status: 404, description: 'Dars topilmadi' })
  getLessonFiles(@Param('id') id: string) {
    return this.lessonsService.getLessonFiles(id);
  }

  @Delete('files/:fileId')
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Dars faylini o\'chirish (MENTOR, ADMIN)' })
  @ApiParam({ name: 'fileId', type: 'number' })
  @ApiResponse({ status: 200, description: 'Fayl muvaffaqiyatli o\'chirildi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Fayl topilmadi' })
  removeLessonFile(
    @Param('fileId', ParseIntPipe) fileId: number,
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
  ) {
    return this.lessonsService.removeLessonFile(fileId, userId, role);
  }
}