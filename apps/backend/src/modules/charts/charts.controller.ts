import { Controller, Get, Query, DefaultValuePipe, ParseIntPipe } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ChartsService } from './charts.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('charts')
@Controller('charts')
export class ChartsController {
  constructor(private readonly chartsService: ChartsService) {}

  @Public()
  @Get('new')
  getNew(@Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number) {
    return this.chartsService.getNew(Math.min(limit, 50));
  }

  @Public()
  @Get('best')
  getBest(@Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number) {
    return this.chartsService.getBest(Math.min(limit, 50));
  }

  @Public()
  @Get('trending')
  getTrending(@Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number) {
    return this.chartsService.getTrending(Math.min(limit, 50));
  }
}
