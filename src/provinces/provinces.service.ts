import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ProvincesService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary() {
    const rows = await this.prisma.$queryRaw<
      { id: number; province: string; region: string; restaurantCount: bigint }[]
    >`
      SELECT
        p.id,
        p.name AS province,
        rg.name AS region,
        COUNT(r.id) AS restaurantCount
      FROM provinces p
      JOIN regions rg ON rg.id = p.regionId
      LEFT JOIN districts d ON d.provinceId = p.id
      LEFT JOIN restaurants r ON r.districtId = d.id
      GROUP BY p.id, p.name, rg.name
      ORDER BY restaurantCount DESC, p.name ASC
    `;
    return {
      total: rows.length,
      data: rows.map((row) => ({
        id: row.id,
        province: row.province,
        region: row.region,
        restaurantCount: Number(row.restaurantCount),
      })),
    };
  }
}
