import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateMentorProfileDto } from './dto/update-mentor-profile.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  // Barcha foydalanuvchilarni olish (faqat ADMIN uchun)
  async findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        phone: true,
        email: true,
        fullName: true,
        role: true,
        image: true,
        isEmailVerified: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Bitta foydalanuvchini ID orqali olish
  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        phone: true,
        email: true,
        fullName: true,
        role: true,
        image: true,
        isEmailVerified: true,
        createdAt: true,
        mentorProfile: {
          select: {
            id: true,
            about: true,
            job: true,
            experience: true,
            telegram: true,
            instagram: true,
            linkedin: true,
            facebook: true,
            github: true,
            website: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    return user;
  }

  // Foydalanuvchi ma'lumotlarini yangilash
  async update(id: number, dto: UpdateUserDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });

    if (!user) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    return this.prisma.user.update({
      where: { id },
      data: {
        fullName: dto.fullName,
        image: dto.image,
      },
      select: {
        id: true,
        phone: true,
        email: true,
        fullName: true,
        role: true,
        image: true,
        isEmailVerified: true,
        createdAt: true,
      },
    });
  }

  // Parolni o'zgartirish
  async changePassword(id: number, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });

    if (!user) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    // Eski parolni tekshirish
    const isOldPasswordValid = await bcrypt.compare(dto.oldPassword, user.password);

    if (!isOldPasswordValid) {
      throw new BadRequestException('Eski parol noto\'g\'ri');
    }

    // Yangi parolni hash qilish
    const hashedNewPassword = await bcrypt.hash(dto.newPassword, 10);

    await this.prisma.user.update({
      where: { id },
      data: { password: hashedNewPassword },
    });

    return { message: 'Parol muvaffaqiyatli o\'zgartirildi' };
  }

  // Foydalanuvchini o'chirish
  async remove(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id } });

    if (!user) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    await this.prisma.user.delete({ where: { id } });

    return { message: 'Foydalanuvchi muvaffaqiyatli o\'chirildi' };
  }

  // Mentor profilini yangilash yoki yaratish
  async updateMentorProfile(userId: number, dto: UpdateMentorProfileDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { mentorProfile: true },
    });

    if (!user) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    if (user.role !== UserRole.MENTOR && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Faqat mentorlar profil yaratishi mumkin');
    }

    // Agar mentor profil mavjud bo'lsa, yangilash
    if (user.mentorProfile) {
      return this.prisma.mentorProfile.update({
        where: { userId },
        data: {
          about: dto.about,
          job: dto.job,
          experience: dto.experience,
          telegram: dto.telegram,
          instagram: dto.instagram,
          linkedin: dto.linkedin,
          facebook: dto.facebook,
          github: dto.github,
          website: dto.website,
        },
      });
    }

    // Agar mavjud bo'lmasa, yangi yaratish
    if (!dto.experience && dto.experience !== 0) {
      throw new BadRequestException('Tajriba maydoni talab qilinadi');
    }

    return this.prisma.mentorProfile.create({
      data: {
        userId,
        experience: dto.experience,
        about: dto.about,
        job: dto.job,
        telegram: dto.telegram,
        instagram: dto.instagram,
        linkedin: dto.linkedin,
        facebook: dto.facebook,
        github: dto.github,
        website: dto.website,
      },
    });
  }

  // Mentorlarni olish
  async findAllMentors() {
    return this.prisma.user.findMany({
      where: { 
        role: UserRole.MENTOR,
      },
      select: {
        id: true,
        fullName: true,
        image: true,
        email: true,
        phone: true,
        mentorProfile: {
          select: {
            id: true,
            about: true,
            job: true,
            experience: true,
            telegram: true,
            instagram: true,
            linkedin: true,
            facebook: true,
            github: true,
            website: true,
          },
        },
        _count: {
          select: {
            mentorCourses: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Foydalanuvchi rolini o'zgartirish (faqat ADMIN uchun)
  async changeRole(userId: number, newRole: UserRole) {
    const user = await this.prisma.user.findUnique({ 
      where: { id: userId },
      include: { mentorProfile: true },
    });

    if (!user) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    // Agar MENTOR ga o'zgartirilsa va mentor profil yo'q bo'lsa, yaratish
    if (newRole === UserRole.MENTOR && !user.mentorProfile) {
      await this.prisma.mentorProfile.create({
        data: {
          userId,
          experience: 0,
        },
      });
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { role: newRole },
      select: {
        id: true,
        phone: true,
        email: true,
        fullName: true,
        role: true,
        image: true,
        createdAt: true,
      },
    });
  }
}