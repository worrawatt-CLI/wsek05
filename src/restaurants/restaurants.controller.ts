import { Controller, Get, Param, Query } from '@nestjs/common';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import {
  QueryRestaurantSchema,
  RestaurantIdParamSchema,
  SearchKeywordSchema,
  type QueryRestaurantDto,
  type RestaurantIdParamDto,
  type SearchKeywordDto,
} from './restaurant.schema.js';
import { RestaurantsService } from './restaurants.service.js';

@Controller({ path: 'restaurants', version: '1' })
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  @Get()
  findAll(
    @Query(new ZodValidationPipe(QueryRestaurantSchema))
    query: QueryRestaurantDto,
  ) {
    return this.restaurantsService.findAll(query);
  }

  // ต้องประกาศไว้เหนือ @Get(':id') เสมอ
  @Get('michelin')
  findMichelin() {
    return this.restaurantsService.findMichelin();
  }

  @Get('search-raw')
  async searchRaw(
    @Query(new ZodValidationPipe(SearchKeywordSchema)) { q }: SearchKeywordDto,
  ) {
    return { data: await this.restaurantsService.searchRaw(q) };
  }

  @Get('search-orm')
  async searchOrm(
    @Query(new ZodValidationPipe(SearchKeywordSchema)) { q }: SearchKeywordDto,
  ) {
    return { data: await this.restaurantsService.searchOrm(q) };
  }

  @Get(':id')
  findOne(
    @Param(new ZodValidationPipe(RestaurantIdParamSchema))
    { id }: RestaurantIdParamDto,
  ) {
    return this.restaurantsService.findOne(id);
  }
}
