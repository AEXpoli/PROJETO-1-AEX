import { BadRequestException, Controller, Get, Header, Query, Req, UnauthorizedException } from '@nestjs/common';
import { adminHistoryQuerySchema } from '@aex/validation';
import { RequireOrganization } from '../auth/auth.decorators';
import type { AuthenticatedRequest } from '../auth/auth.types';
import { AdminReportingService } from './admin-reporting.service';

@Controller('organizations/:organizationId/admin')
@RequireOrganization('admin')
export class AdminReportingController {
  constructor(private readonly reports: AdminReportingService) {}

  private context(request: AuthenticatedRequest) {
    if (!request.identity || request.membership?.role !== 'admin') throw new UnauthorizedException();
    return { user: request.identity.id, organization: request.membership.organization_id };
  }

  @Get('report')
  @Header('Cache-Control', 'no-store')
  report(@Req() request: AuthenticatedRequest) {
    const context = this.context(request);
    return this.reports.report(context.user, context.organization);
  }

  @Get('results')
  @Header('Cache-Control', 'no-store')
  history(@Req() request: AuthenticatedRequest, @Query() query: unknown) {
    const context = this.context(request);
    const filters = adminHistoryQuerySchema.safeParse(query);
    if (!filters.success) throw new BadRequestException('Filtros de histórico inválidos.');
    return this.reports.history(context.user, context.organization, filters.data);
  }
}
