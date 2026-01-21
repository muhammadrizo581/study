import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CourseCategoriesService {
  constructor(private prisma: PrismaService) {}

  // Kategoriya yaratish
  async create(dto: CreateCategoryDto) {
    // Kategoriya nomi mavjudligini tekshirish
    const existing = await this.prisma.courseCategory.findFirst({
      where: { name: dto.name },
    });

    if (existing) {
      throw new ConflictException('Bu kategoriya allaqachon mavjud');
    }

    return this.prisma.courseCategory.create({
      data: dto,
    });
  }

  // Barcha kategoriyalarni olish
  async findAll() {
    return this.prisma.courseCategory.findMany({
      include: {
        _count: {
          select: { courses: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Bitta kategoriyani olish
  async findOne(id: number) {
    const category = await this.prisma.courseCategory.findUnique({
      where: { id },
      include: {
        courses: {
          where: { published: true },
          select: {
            id: true,
            name: true,
            about: true,
            price: true,
            banner: true,
            level: true,
            createdAt: true,
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Kategoriya topilmadi');
    }

    return category;
  }

  // Kategoriyani yangilash
  async update(id: number, dto: UpdateCategoryDto) {
    await this.findOne(id); // Mavjudligini tekshirish

    return this.prisma.courseCategory.update({
      where: { id },
      data: dto,
    });
  }

  // Kategoriyani o'chirish
  async remove(id: number) {
    await this.findOne(id);

    await this.prisma.courseCategory.delete({
      where: { id },
    });

    return { message: 'Kategoriya o\'chirildi' };
  }
}