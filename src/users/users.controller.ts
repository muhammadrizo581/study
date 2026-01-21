import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateMentorProfileDto } from './dto/update-mentor-profile.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Users')
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Barcha foydalanuvchilarni olish (faqat ADMIN)' })
  @ApiResponse({ status: 200, description: 'Foydalanuvchilar ro\'yxati' })
  findAll() {
    return this.usersService.findAll();
  }

  @Get('mentors')
  @ApiOperation({ summary: 'Barcha mentorlarni olish' })
  @ApiResponse({ status: 200, description: 'Mentorlar ro\'yxati' })
  findAllMentors() {
    return this.usersService.findAllMentors();
  }

  @Get('profile')
  @ApiOperation({ summary: 'Joriy foydalanuvchi profilini olish' })
  @ApiResponse({ status: 200, description: 'Profil ma\'lumotlari' })
  getProfile(@GetUser('id') userId: number) {
    return this.usersService.findOne(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Foydalanuvchini ID orqali olish' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiResponse({ status: 200, description: 'Foydalanuvchi topildi' })
  @ApiResponse({ status: 404, description: 'Foydalanuvchi topilmadi' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne(id);
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Profil ma\'lumotlarini yangilash' })
  @ApiResponse({ status: 200, description: 'Profil yangilandi' })
  updateProfile(@GetUser('id') userId: number, @Body() dto: UpdateUserDto) {
    return this.usersService.update(userId, dto);
  }

  @Patch('change-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Parolni o\'zgartirish' })
  @ApiResponse({ status: 200, description: 'Parol o\'zgartirildi' })
  @ApiResponse({ status: 400, description: 'Eski parol noto\'g\'ri' })
  changePassword(@GetUser('id') userId: number, @Body() dto: ChangePasswordDto) {
    return this.usersService.changePassword(userId, dto);
  }

  @Patch('mentor-profile')
  @Roles(UserRole.MENTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Mentor profilini yangilash (faqat MENTOR va ADMIN)' })
  @ApiResponse({ status: 200, description: 'Mentor profil yangilandi' })
  updateMentorProfile(
    @GetUser('id') userId: number,
    @Body() dto: UpdateMentorProfileDto,
  ) {
    return this.usersService.updateMentorProfile(userId, dto);
  }

  @Post(':id/change-role')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Foydalanuvchi rolini o\'zgartirish (faqat ADMIN)' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiResponse({ status: 200, description: 'Rol o\'zgartirildi' })
  changeRole(
    @Param('id', ParseIntPipe) id: number,
    @Body('role') role: UserRole,
  ) {
    return this.usersService.changeRole(id, role);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Foydalanuvchini o\'chirish (faqat ADMIN)' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiResponse({ status: 200, description: 'Foydalanuvchi o\'chirildi' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.remove(id);
  }
}