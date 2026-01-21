import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { PurchaseCourseDto } from './dto/purchase-course.dto';
import { AddRatingDto } from './dto/add-rating.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class CoursesService {
  constructor(private prisma: PrismaService) {}

  // Kurs yaratish
  async create(mentorId: number, dto: CreateCourseDto) {
    // Kategoriya mavjudligini tekshirish
    const category = await this.prisma.courseCategory.findUnique({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new NotFoundException('Kategoriya topilmadi');
    }

    // Mentor mavjudligini tekshirish
    const mentor = await this.prisma.user.findUnique({
      where: { id: mentorId },
    });

    if (!mentor || (mentor.role !== UserRole.MENTOR && mentor.role !== UserRole.ADMIN)) {
      throw new ForbiddenException('Faqat mentorlar kurs yaratishi mumkin');
    }

    return this.prisma.course.create({
      data: {
        name: dto.name,
        about: dto.about,
        price: dto.price,
        banner: dto.banner,
        introVideo: dto.introVideo,
        level: dto.level,
        categoryId: dto.categoryId,
        mentorId: mentorId,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        mentor: {
          select: {
            id: true,
            fullName: true,
            image: true,
            email: true,
          },
        },
      },
    });
  }

  // Barcha kurslarni olish
async findAll(published?: boolean, page: number = 1, limit: number = 10) {
  const skip = (page - 1) * limit;
  const where = published !== undefined ? { published } : {};

  const [data, total] = await Promise.all([
    this.prisma.course.findMany({
      where,
      skip,
      take: limit,
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        mentor: {
          select: {
            id: true,
            fullName: true,
            image: true,
          },
        },
        _count: {
          select: {
            ratings: true,
            purchasedCourses: true,
            lessonGroups: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    this.prisma.course.count({ where }),
  ]);

  return {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

  // Bitta kursni olish
  async findOne(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        mentor: {
          select: {
            id: true,
            fullName: true,
            image: true,
            email: true,
            role: true,
          },
        },
        lessonGroups: {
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
          },
          orderBy: { createdAt: 'asc' },
        },
        ratings: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                image: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        _count: {
          select: {
            purchasedCourses: true,
            ratings: true,
            lessonGroups: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException('Kurs topilmadi');
    }

    // O'rtacha reytingni hisoblash
    const avgRating = course.ratings.length > 0
      ? course.ratings.reduce((sum, r) => sum + r.rate, 0) / course.ratings.length
      : 0;

    return {
      ...course,
      avgRating: Number(avgRating.toFixed(1)),
    };
  }

  // Kursni yangilash
  async update(id: string, mentorId: number, userRole: UserRole, dto: UpdateCourseDto) {
    const course = await this.prisma.course.findUnique({
      where: { id },
    });

    if (!course) {
      throw new NotFoundException('Kurs topilmadi');
    }

    // Faqat kurs egasi yoki admin yangilashi mumkin
    if (userRole !== UserRole.ADMIN && course.mentorId !== mentorId) {
      throw new ForbiddenException('Siz bu kursni yangilash huquqiga ega emassiz');
    }

    // Agar kategoriya o'zgartirilsa, mavjudligini tekshirish
    if (dto.categoryId) {
      const category = await this.prisma.courseCategory.findUnique({
        where: { id: dto.categoryId },
      });

      if (!category) {
        throw new NotFoundException('Yangi kategoriya topilmadi');
      }
    }

    return this.prisma.course.update({
      where: { id },
      data: {
        name: dto.name,
        about: dto.about,
        price: dto.price,
        banner: dto.banner,
        introVideo: dto.introVideo,
        level: dto.level,
        published: dto.published,
        categoryId: dto.categoryId,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        mentor: {
          select: {
            id: true,
            fullName: true,
            image: true,
          },
        },
      },
    });
  }

  // Kursni o'chirish
  async remove(id: string, mentorId: number, userRole: UserRole) {
    const course = await this.prisma.course.findUnique({
      where: { id },
    });

    if (!course) {
      throw new NotFoundException('Kurs topilmadi');
    }

    // Faqat kurs egasi yoki admin o'chirishi mumkin
    if (userRole !== UserRole.ADMIN && course.mentorId !== mentorId) {
      throw new ForbiddenException('Siz bu kursni o\'chirish huquqiga ega emassiz');
    }

    await this.prisma.course.delete({
      where: { id },
    });

    return { message: 'Kurs muvaffaqiyatli o\'chirildi' };
  }

  // Kursni sotib olish
  async purchaseCourse(userId: number, courseId: string, dto: PurchaseCourseDto) {
    // Kursni tekshirish
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Kurs topilmadi');
    }

    if (!course.published) {
      throw new BadRequestException('Bu kurs hali nashr qilinmagan');
    }

    // Allaqachon sotib olinganligini tekshirish
    const existingPurchase = await this.prisma.purchasedCourse.findUnique({
      where: {
        courseId_userId: {
          courseId,
          userId,
        },
      },
    });

    if (existingPurchase) {
      throw new BadRequestException('Siz bu kursni allaqachon sotib olgansiz');
    }

    // Tayinlangan kursligini tekshirish
    const assignedCourse = await this.prisma.assignedCourse.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
    });

    if (assignedCourse) {
      throw new BadRequestException('Bu kurs sizga allaqachon tayinlangan');
    }

    // Kursni sotib olish
    return this.prisma.purchasedCourse.create({
      data: {
        courseId,
        userId,
        amount: dto.amount || course.price,
        paidVia: dto.paidVia,
      },
      include: {
        course: {
          select: {
            id: true,
            name: true,
            banner: true,
            price: true,
            level: true,
          },
        },
      },
    });
  }

  // Kursga reyting qo'shish
  async addRating(userId: number, courseId: string, dto: AddRatingDto) {
    // Kurs mavjudligini tekshirish
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Kurs topilmadi');
    }

    // Foydalanuvchi kursni sotib olgan yoki tayinlanganligini tekshirish
    const hasCourse = await this.prisma.user.findFirst({
      where: {
        id: userId,
        OR: [
          { purchasedCourses: { some: { courseId } } },
          { assignedCourses: { some: { courseId } } },
        ],
      },
    });

    if (!hasCourse) {
      throw new ForbiddenException('Reyting qo\'shish uchun kursni sotib olish yoki tayinlangan bo\'lish kerak');
    }

    // Mavjud reytingni tekshirish
    const existingRating = await this.prisma.rating.findFirst({
      where: {
        courseId,
        userId,
      },
    });

    if (existingRating) {
      // Mavjud reytingni yangilash
      return this.prisma.rating.update({
        where: { id: existingRating.id },
        data: {
          rate: dto.rate,
          comment: dto.comment,
        },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              image: true,
            },
          },
        },
      });
    }

    // Yangi reyting yaratish
    return this.prisma.rating.create({
      data: {
        rate: dto.rate,
        comment: dto.comment,
        courseId,
        userId,
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            image: true,
          },
        },
      },
    });
  }

  // Foydalanuvchiga kurs tayinlash (ADMIN)
  async assignCourse(userId: number, courseId: string) {
    // Kurs mavjudligini tekshirish
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Kurs topilmadi');
    }

    // Foydalanuvchi mavjudligini tekshirish
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    // Allaqachon tayinlanganligini tekshirish
    const existingAssignment = await this.prisma.assignedCourse.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
    });

    if (existingAssignment) {
      throw new BadRequestException('Bu kurs allaqachon foydalanuvchiga tayinlangan');
    }

    // Sotib olinganligini tekshirish
    const purchased = await this.prisma.purchasedCourse.findUnique({
      where: {
        courseId_userId: {
          courseId,
          userId,
        },
      },
    });

    if (purchased) {
      throw new BadRequestException('Foydalanuvchi bu kursni allaqachon sotib olgan');
    }

    return this.prisma.assignedCourse.create({
      data: {
        userId,
        courseId,
      },
      include: {
        course: {
          select: {
            id: true,
            name: true,
            banner: true,
            level: true,
          },
        },
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });
  }

  // Mening kurslarim
  async getMyCourses(userId: number) {
    return this.prisma.course.findMany({
      where: {
        OR: [
          { purchasedCourses: { some: { userId } } },
          { assignedCourses: { some: { userId } } },
        ],
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        mentor: {
          select: {
            id: true,
            fullName: true,
            image: true,
          },
        },
        _count: {
          select: {
            lessonGroups: true,
            ratings: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
  // findAll funksiyasini topib, to'liq almashtiring

}