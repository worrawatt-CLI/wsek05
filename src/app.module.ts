import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { BooksModule } from './books/books.module.js';
import { EquipmentsModule } from './equipments/equipments.module.js';
import { ProvincesModule } from './provinces/provinces.module.js';
import { RegionsModule } from './regions/regions.module.js';
import { RestaurantsModule } from './restaurants/restaurants.module.js';

@Module({
  imports: [
    BooksModule,
    EquipmentsModule,
    RestaurantsModule,
    RegionsModule,
    ProvincesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
