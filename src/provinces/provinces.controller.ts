import { Controller, Get } from '@nestjs/common';
import { ProvincesService } from './provinces.service.js';

@Controller({ path: 'provinces', version: '1' })
export class ProvincesController {
  constructor(private readonly provincesService: ProvincesService) {}

  @Get('summary')
  getSummary() {
    return this.provincesService.getSummary();
  }
}
