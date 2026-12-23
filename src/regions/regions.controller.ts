import { Controller, Get, Param, Query } from '@nestjs/common';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import {
  QueryRestaurantSchema,
  RegionNameParamSchema,
  type QueryRestaurantDto,
  type RegionNameParamDto,
} from '../restaurants/restaurant.schema.js';
import { RegionsService } from './regions.service.js';

@Controller({ path: 'regions', version: '1' })
export class RegionsController {
  constructor(private readonly regionsService: RegionsService) {}

  @Get(':name/restaurants')
  findRestaurants(
    @Param(new ZodValidationPipe(RegionNameParamSchema))
    { name }: RegionNameParamDto,
    @Query(new ZodValidationPipe(QueryRestaurantSchema))
    query: QueryRestaurantDto,
  ) {
    return this.regionsService.findRestaurantsByRegion(name, query);
  }
}
