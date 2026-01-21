import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHomeworkDto } from './dto/create-homework.dto';
import { UpdateHomeworkDto } from './dto/update-homework.dto';
import { SubmitHomeworkDto } from './dto/submit-homework.dto';
import { ReviewHomeworkDto } from './dto/review-homework.dto';
import { UserRole, HomeworkSubStatus } from '@prisma/client';

@Injectable()
export class HomeworkService {
  constructor(private prisma: PrismaService) {}

  // Uy vazifa yaratish
  async create(userId: number, userRole: UserRole, dto: CreateHomeworkDto) {
    // Dars mavjudligini tekshirish
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: dto.lessonId },
      include: {
        group: {
          include: {
            course: true,
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Dars topilmadi');
    }

    // Faqat kurs egasi yoki admin yaratishi mumkin
    if (userRole !== UserRole.ADMIN && lesson.group.course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu darsga vazifa qo\'shish huquqiga ega emassiz');
    }

    return this.prisma.homework.create({
      data: {
        title: dto.title,
        description: dto.description,
        lessonId: dto.lessonId,
      },
      include: {
        lesson: {
          select: {
            id: true,
            name: true,
            group: {
              select: {
                id: true,
                name: true,
                courseId: true,
              },
            },
          },
        },
      },
    });
  }

  // Barcha vazifalarni olish (Dars bo'yicha)
  async findAllByLesson(lessonId: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
    });

    if (!lesson) {
      throw new NotFoundException('Dars topilmadi');
    }

    return this.prisma.homework.findMany({
      where: { lessonId },
      include: {
        _count: {
          select: { submissions: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Bitta vazifani olish
  async findOne(id: number) {
    const homework = await this.prisma.homework.findUnique({
      where: { id },
      include: {
        lesson: {
          select: {
            id: true,
            name: true,
            group: {
              select: {
                id: true,
                name: true,
                course: {
                  select: {
                    id: true,
                    name: true,
                    mentorId: true,
                  },
                },
              },
            },
          },
        },
        submissions: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                image: true,
              },
            },
          },
          orderBy: { submittedAt: 'desc' },
        },
      },
    });

    if (!homework) {
      throw new NotFoundException('Vazifa topilmadi');
    }

    return homework;
  }

  // Vazifani yangilash
  async update(id: number, userId: number, userRole: UserRole, dto: UpdateHomeworkDto) {
    const homework = await this.prisma.homework.findUnique({
      where: { id },
      include: {
        lesson: {
          include: {
            group: {
              include: {
                course: true,
              },
            },
          },
        },
      },
    });

    if (!homework) {
      throw new NotFoundException('Vazifa topilmadi');
    }

    // Faqat kurs egasi yoki admin yangilashi mumkin
    if (userRole !== UserRole.ADMIN && homework.lesson.group.course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu vazifani yangilash huquqiga ega emassiz');
    }

    return this.prisma.homework.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
      },
      include: {
        lesson: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  // Vazifani o'chirish
  async remove(id: number, userId: number, userRole: UserRole) {
    const homework = await this.prisma.homework.findUnique({
      where: { id },
      include: {
        lesson: {
          include: {
            group: {
              include: {
                course: true,
              },
            },
          },
        },
      },
    });

    if (!homework) {
      throw new NotFoundException('Vazifa topilmadi');
    }

    // Faqat kurs egasi yoki admin o'chirishi mumkin
    if (userRole !== UserRole.ADMIN && homework.lesson.group.course.mentorId !== userId) {
      throw new ForbiddenException('Siz bu vazifani o\'chirish huquqiga ega emassiz');
    }

    await this.prisma.homework.delete({
      where: { id },
    });

    return { message: 'Vazifa muvaffaqiyatli o\'chirildi' };
  }

  // Vazifa topshirish
  async submitHomework(homeworkId: number, userId: number, dto: SubmitHomeworkDto) {
    // Vazifa mavjudligini tekshirish
    const homework = await this.prisma.homework.findUnique({
      where: { id: homeworkId },
      include: {
        lesson: {
          include: {
            group: {
              include: {
                course: true,
              },
            },
          },
        },
      },
    });

    if (!homework) {
      throw new NotFoundException('Vazifa topilmadi');
    }

    // Kursga kirish huquqini tekshirish
    const hasAccess = await this.prisma.user.findFirst({
      where: {
        id: userId,
        OR: [
          { purchasedCourses: { some: { courseId: homework.lesson.group.courseId } } },
          { assignedCourses: { some: { courseId: homework.lesson.group.courseId } } },
        ],
      },
    });

    if (!hasAccess) {
      throw new ForbiddenException('Siz bu vazifani topshirish huquqiga ega emassiz');
    }

    // Allaqachon topshirganligini tekshirish
    const existingSubmission = await this.prisma.homeworkSubmission.findFirst({
      where: {
        homeworkId,
        userId,
      },
    });

    if (existingSubmission) {
      // Mavjud topshiriqni yangilash
      return this.prisma.homeworkSubmission.update({
        where: { id: existingSubmission.id },
        data: {
          fileUrl: dto.fileUrl,
          comment: dto.comment,
          status: HomeworkSubStatus.PENDING,
          submittedAt: new Date(),
        },
        include: {
          homework: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      });
    }

    // Yangi topshiriq yaratish
    return this.prisma.homeworkSubmission.create({
      data: {
        homeworkId,
        userId,
        fileUrl: dto.fileUrl,
        comment: dto.comment,
        status: HomeworkSubStatus.PENDING,
      },
      include: {
        homework: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });
  }

  // Vazifani tekshirish (Mentor yoki Admin)
  async reviewSubmission(
    submissionId: number,
    userId: number,
    userRole: UserRole,
    dto: ReviewHomeworkDto,
  ) {
    const submission = await this.prisma.homeworkSubmission.findUnique({
      where: { id: submissionId },
      include: {
        homework: {
          include: {
            lesson: {
              include: {
                group: {
                  include: {
                    course: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!submission) {
      throw new NotFoundException('Topshiriq topilmadi');
    }

    // Faqat kurs egasi yoki admin tekshirishi mumkin
    if (
      userRole !== UserRole.ADMIN &&
      submission.homework.lesson.group.course.mentorId !== userId
    ) {
      throw new ForbiddenException('Siz bu topshiriqni tekshirish huquqiga ega emassiz');
    }

    return this.prisma.homeworkSubmission.update({
      where: { id: submissionId },
      data: {
        status: dto.status,
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
        homework: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });
  }

  // Mening topshiriqlarim
  async getMySubmissions(userId: number) {
    return this.prisma.homeworkSubmission.findMany({
      where: { userId },
      include: {
        homework: {
          select: {
            id: true,
            title: true,
            description: true,
            lesson: {
              select: {
                id: true,
                name: true,
                group: {
                  select: {
                    id: true,
                    name: true,
                    course: {
                      select: {
                        id: true,
                        name: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { submittedAt: 'desc' },
    });
  }

  // Barcha topshiriqlar (Mentor/Admin uchun)
  async getAllSubmissions(userId: number, userRole: UserRole, courseId?: string) {
    // Agar ADMIN bo'lsa, barcha topshiriqlarni ko'rish mumkin
    if (userRole === UserRole.ADMIN) {
      const where = courseId
        ? {
            homework: {
              lesson: {
                group: {
                  courseId,
                },
              },
            },
          }
        : {};

      return this.prisma.homeworkSubmission.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              image: true,
            },
          },
          homework: {
            select: {
              id: true,
              title: true,
              lesson: {
                select: {
                  id: true,
                  name: true,
                  group: {
                    select: {
                      id: true,
                      name: true,
                      course: {
                        select: {
                          id: true,
                          name: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { submittedAt: 'desc' },
      });
    }

    // Agar MENTOR bo'lsa, faqat o'z kurslaridagi topshiriqlarni ko'rish mumkin
    return this.prisma.homeworkSubmission.findMany({
      where: {
        homework: {
          lesson: {
            group: {
              course: {
                mentorId: userId,
                ...(courseId && { id: courseId }),
              },
            },
          },
        },
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            image: true,
          },
        },
        homework: {
          select: {
            id: true,
            title: true,
            lesson: {
              select: {
                id: true,
                name: true,
                group: {
                  select: {
                    id: true,
                    name: true,
                    course: {
                      select: {
                        id: true,
                        name: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { submittedAt: 'desc' },
    });
  }

  // Bitta topshiriqni olish
  async getSubmission(submissionId: number, userId: number, userRole: UserRole) {
    const submission = await this.prisma.homeworkSubmission.findUnique({
      where: { id: submissionId },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            image: true,
            email: true,
          },
        },
        homework: {
          include: {
            lesson: {
              select: {
                id: true,
                name: true,
                group: {
                  select: {
                    id: true,
                    name: true,
                    course: {
                      select: {
                        id: true,
                        name: true,
                        mentorId: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!submission) {
      throw new NotFoundException('Topshiriq topilmadi');
    }

    // Faqat o'zining topshirig'i yoki kurs mentori yoki admin ko'rishi mumkin
    if (
      userRole !== UserRole.ADMIN &&
      submission.userId !== userId &&
      submission.homework.lesson.group.course.mentorId !== userId
    ) {
      throw new ForbiddenException('Siz bu topshiriqni ko\'rish huquqiga ega emassiz');
    }

    return submission;
  }
}