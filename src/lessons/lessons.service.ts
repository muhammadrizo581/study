import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLessonGroupDto } from './dto/create-lesson-group.dto';
import { UpdateLessonGroupDto } from './dto/update-lesson-group.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';
import { AddLessonFileDto } from './dto/add-lesson-file.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class LessonsService {
  constructor(private prisma: PrismaService) {}

  // ============== LESSON GROUPS ==============

  // Lesson Group yaratish
  async createGroup(userId: number, userRole: UserRole, dto: CreateLessonGroupDto) {
    // Kurs mavjudligini tekshirish
    const course = await this.prisma.course.findUnique({
      where: { id: dto.courseId },
    });

    if (!course) {
      throw new NotFoundException('Kurs topilmadi');
    }

    // Faqat kurs egasi yoki admin yaratishi mumkin
    if (userRole !== UserRole.ADMIN && course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu kursga bo\'lim qo\'shish huquqiga ega emassiz');
    }

    return this.prisma.lessonGroup.create({
      data: {
        name: dto.name,
        courseId: dto.courseId,
      },
      include: {
        _count: {
          select: { lessons: true },
        },
      },
    });
  }

  // Kurs bo'yicha barcha grouplarni olish
  async findAllGroups(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Kurs topilmadi');
    }

    return this.prisma.lessonGroup.findMany({
      where: { courseId },
      include: {
        lessons: {
          select: {
            id: true,
            name: true,
            about: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'asc' },
        },
        _count: {
          select: { lessons: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  // Bitta groupni olish
  async findOneGroup(id: number) {
    const group = await this.prisma.lessonGroup.findUnique({
      where: { id },
      include: {
        course: {
          select: {
            id: true,
            name: true,
            mentorId: true,
          },
        },
        lessons: {
          select: {
            id: true,
            name: true,
            about: true,
            video: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!group) {
      throw new NotFoundException('Bo\'lim topilmadi');
    }

    return group;
  }

  // Groupni yangilash
  async updateGroup(id: number, userId: number, userRole: UserRole, dto: UpdateLessonGroupDto) {
    const group = await this.prisma.lessonGroup.findUnique({
      where: { id },
      include: { course: true },
    });

    if (!group) {
      throw new NotFoundException('Bo\'lim topilmadi');
    }

    // Faqat kurs egasi yoki admin yangilashi mumkin
    if (userRole !== UserRole.ADMIN && group.course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu bo\'limni yangilash huquqiga ega emassiz');
    }

    return this.prisma.lessonGroup.update({
      where: { id },
      data: {
        name: dto.name,
      },
      include: {
        _count: {
          select: { lessons: true },
        },
      },
    });
  }

  // Groupni o'chirish
  async removeGroup(id: number, userId: number, userRole: UserRole) {
    const group = await this.prisma.lessonGroup.findUnique({
      where: { id },
      include: { course: true },
    });

    if (!group) {
      throw new NotFoundException('Bo\'lim topilmadi');
    }

    // Faqat kurs egasi yoki admin o'chirishi mumkin
    if (userRole !== UserRole.ADMIN && group.course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu bo\'limni o\'chirish huquqiga ega emassiz');
    }

    await this.prisma.lessonGroup.delete({
      where: { id },
    });

    return { message: 'Bo\'lim muvaffaqiyatli o\'chirildi' };
  }

  // ============== LESSONS ==============

  // Dars yaratish
  async createLesson(userId: number, userRole: UserRole, dto: CreateLessonDto) {
    // Group mavjudligini tekshirish
    const group = await this.prisma.lessonGroup.findUnique({
      where: { id: dto.groupId },
      include: { course: true },
    });

    if (!group) {
      throw new NotFoundException('Bo\'lim topilmadi');
    }

    // Faqat kurs egasi yoki admin yaratishi mumkin
    if (userRole !== UserRole.ADMIN && group.course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu bo\'limga dars qo\'shish huquqiga ega emassiz');
    }

    return this.prisma.lesson.create({
      data: {
        name: dto.name,
        about: dto.about,
        video: dto.video,
        groupId: dto.groupId,
      },
      include: {
        group: {
          select: {
            id: true,
            name: true,
            courseId: true,
          },
        },
      },
    });
  }

  // Bitta darsni olish
  async findOneLesson(id: string, userId?: number) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: {
        group: {
          select: {
            id: true,
            name: true,
            courseId: true,
            course: {
              select: {
                id: true,
                name: true,
                mentorId: true,
              },
            },
          },
        },
        files: {
          select: {
            id: true,
            file: true,
            note: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        homeworks: {
          select: {
            id: true,
            title: true,
            description: true,
            createdAt: true,
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Dars topilmadi');
    }

    // Agar userId berilgan bo'lsa, ko'rilganligini tekshirish
    if (userId) {
      const viewed = await this.prisma.lessonView.findUnique({
        where: {
          lessonId_userId: {
            lessonId: id,
            userId,
          },
        },
      });

      return {
        ...lesson,
        viewed: viewed?.viewed || false,
      };
    }

    return lesson;
  }

  // Darsni yangilash
  async updateLesson(id: string, userId: number, userRole: UserRole, dto: UpdateLessonDto) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: {
        group: {
          include: { course: true },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Dars topilmadi');
    }

    // Faqat kurs egasi yoki admin yangilashi mumkin
    if (userRole !== UserRole.ADMIN && lesson.group.course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu darsni yangilash huquqiga ega emassiz');
    }

    return this.prisma.lesson.update({
      where: { id },
      data: {
        name: dto.name,
        about: dto.about,
        video: dto.video,
      },
      include: {
        group: {
          select: {
            id: true,
            name: true,
            courseId: true,
          },
        },
      },
    });
  }

  // Darsni o'chirish
  async removeLesson(id: string, userId: number, userRole: UserRole) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: {
        group: {
          include: { course: true },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Dars topilmadi');
    }

    // Faqat kurs egasi yoki admin o'chirishi mumkin
    if (userRole !== UserRole.ADMIN && lesson.group.course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu darsni o\'chirish huquqiga ega emassiz');
    }

    await this.prisma.lesson.delete({
      where: { id },
    });

    return { message: 'Dars muvaffaqiyatli o\'chirildi' };
  }

  // Darsni ko'rilgan deb belgilash
  async markLessonViewed(lessonId: string, userId: number, viewed: boolean) {
    // Dars mavjudligini tekshirish
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
    });

    if (!lesson) {
      throw new NotFoundException('Dars topilmadi');
    }

    // Kursga kirish huquqini tekshirish
    const hasAccess = await this.prisma.user.findFirst({
      where: {
        id: userId,
        OR: [
          { purchasedCourses: { some: { course: { lessonGroups: { some: { lessons: { some: { id: lessonId } } } } } } } },
          { assignedCourses: { some: { course: { lessonGroups: { some: { lessons: { some: { id: lessonId } } } } } } } },
        ],
      },
    });

    if (!hasAccess) {
      throw new ForbiddenException('Siz bu darsni ko\'rish huquqiga ega emassiz');
    }

    // Upsert operatsiyasi
    return this.prisma.lessonView.upsert({
      where: {
        lessonId_userId: {
          lessonId,
          userId,
        },
      },
      update: { viewed },
      create: {
        lessonId,
        userId,
        viewed,
      },
    });
  }

  // ============== LESSON FILES ==============

  // Darsga fayl qo'shish
  async addLessonFile(lessonId: string, userId: number, userRole: UserRole, dto: AddLessonFileDto) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        group: {
          include: { course: true },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Dars topilmadi');
    }

    // Faqat kurs egasi yoki admin fayl qo'shishi mumkin
    if (userRole !== UserRole.ADMIN && lesson.group.course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu darsga fayl qo\'shish huquqiga ega emassiz');
    }

    return this.prisma.lessonFile.create({
      data: {
        file: dto.file,
        note: dto.note,
        lessonId,
      },
    });
  }

  // Darsning barcha fayllarini olish
  async getLessonFiles(lessonId: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
    });

    if (!lesson) {
      throw new NotFoundException('Dars topilmadi');
    }

    return this.prisma.lessonFile.findMany({
      where: { lessonId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Faylni o'chirish
  async removeLessonFile(fileId: number, userId: number, userRole: UserRole) {
    const file = await this.prisma.lessonFile.findUnique({
      where: { id: fileId },
      include: {
        lesson: {
          include: {
            group: {
              include: { course: true },
            },
          },
        },
      },
    });

    if (!file) {
      throw new NotFoundException('Fayl topilmadi');
    }

    // Faqat kurs egasi yoki admin o'chirishi mumkin
    if (userRole !== UserRole.ADMIN && file.lesson.group.course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu faylni o\'chirish huquqiga ega emassiz');
    }

    await this.prisma.lessonFile.delete({
      where: { id: fileId },
    });

    return { message: 'Fayl muvaffaqiyatli o\'chirildi' };
  }
}