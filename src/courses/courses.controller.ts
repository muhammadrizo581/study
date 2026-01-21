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
  Query,
  ParseBoolPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { PurchaseCourseDto } from './dto/purchase-course.dto';
import { AddRatingDto } from './dto/add-rating.dto';
import { AssignCourseDto } from './dto/assign-course.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Courses')
@Controller('courses')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Post()
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kurs yaratish (MENTOR, ADMIN)' })
  @ApiResponse({ status: 201, description: 'Kurs muvaffaqiyatli yaratildi' })
  @ApiResponse({ status: 400, description: 'Noto\'g\'ri ma\'lumotlar' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Kategoriya topilmadi' })
  create(
    @GetUser('id') userId: number,
    @Body() createCourseDto: CreateCourseDto,
  ) {
    return this.coursesService.create(userId, createCourseDto);
  }


// findAll methodini topib, to'liq almashtiring
@Get()
@Public()
@ApiOperation({ summary: 'Barcha kurslarni olish' })
@ApiQuery({ name: 'published', required: false, type: Boolean })
@ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
@ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
@ApiResponse({ status: 200, description: 'Kurslar ro\'yxati' })
findAll(
  @Query('published') published?: string,
  @Query('page') page?: number,
  @Query('limit') limit?: number,
) {
  const isPublished = published === 'true' ? true : published === 'false' ? false : undefined;
  return this.coursesService.findAll(isPublished, page || 1, limit || 10);
}

  @Get('my-courses')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mening kurslarim (sotib olingan va tayinlangan)' })
  @ApiResponse({ status: 200, description: 'Sizning kurslaringiz ro\'yxati' })
  @ApiResponse({ status: 401, description: 'Autentifikatsiya qilinmagan' })
  getMyCourses(@GetUser('id') userId: number) {
    return this.coursesService.getMyCourses(userId);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Kursni ID orqali olish' })
  @ApiParam({ name: 'id', type: 'string', description: 'Kurs UUID' })
  @ApiResponse({ status: 200, description: 'Kurs topildi' })
  @ApiResponse({ status: 404, description: 'Kurs topilmadi' })
  findOne(@Param('id') id: string) {
    return this.coursesService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kursni yangilash (MENTOR, ADMIN)' })
  @ApiParam({ name: 'id', type: 'string', description: 'Kurs UUID' })
  @ApiResponse({ status: 200, description: 'Kurs muvaffaqiyatli yangilandi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Kurs topilmadi' })
  update(
    @Param('id') id: string,
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
    @Body() updateCourseDto: UpdateCourseDto,
  ) {
    return this.coursesService.update(id, userId, role, updateCourseDto);
  }

  @Delete(':id')
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Kursni o\'chirish (MENTOR, ADMIN)' })
  @ApiParam({ name: 'id', type: 'string', description: 'Kurs UUID' })
  @ApiResponse({ status: 200, description: 'Kurs muvaffaqiyatli o\'chirildi' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Kurs topilmadi' })
  remove(
    @Param('id') id: string,
    @GetUser('id') userId: number,
    @GetUser('role') role: UserRole,
  ) {
    return this.coursesService.remove(id, userId, role);
  }

  @Post(':id/purchase')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kursni sotib olish' })
  @ApiParam({ name: 'id', type: 'string', description: 'Kurs UUID' })
  @ApiResponse({ status: 201, description: 'Kurs muvaffaqiyatli sotib olindi' })
  @ApiResponse({ status: 400, description: 'Allaqachon sotib olingan yoki tayinlangan' })
  @ApiResponse({ status: 404, description: 'Kurs topilmadi' })
  purchaseCourse(
    @Param('id') id: string,
    @GetUser('id') userId: number,
    @Body() purchaseCourseDto: PurchaseCourseDto,
  ) {
    return this.coursesService.purchaseCourse(userId, id, purchaseCourseDto);
  }

  @Post(':id/rating')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kursga reyting va sharh qo\'shish' })
  @ApiParam({ name: 'id', type: 'string', description: 'Kurs UUID' })
  @ApiResponse({ status: 201, description: 'Reyting muvaffaqiyatli qo\'shildi' })
  @ApiResponse({ status: 400, description: 'Kursni sotib olish kerak' })
  @ApiResponse({ status: 403, description: 'Ruxsat etilmagan' })
  @ApiResponse({ status: 404, description: 'Kurs topilmadi' })
  addRating(
    @Param('id') id: string,
    @GetUser('id') userId: number,
    @Body() addRatingDto: AddRatingDto,
  ) {
    return this.coursesService.addRating(userId, id, addRatingDto);
  }

  @Post(':id/assign')
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Foydalanuvchiga kurs tayinlash (faqat ADMIN)' })
  @ApiParam({ name: 'id', type: 'string', description: 'Kurs UUID' })
  @ApiResponse({ status: 201, description: 'Kurs muvaffaqiyatli tayinlandi' })
  @ApiResponse({ status: 400, description: 'Allaqachon tayinlangan yoki sotib olingan' })
  @ApiResponse({ status: 404, description: 'Kurs yoki foydalanuvchi topilmadi' })
  assignCourse(@Param('id') id: string, @Body() assignCourseDto: AssignCourseDto) {
    return this.coursesService.assignCourse(assignCourseDto.userId, id);
  }
}