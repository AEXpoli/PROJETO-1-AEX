import { Controller, Get, Header, Req } from '@nestjs/common';
import type { AdminReport } from '@aex/types';
import { RequireOrganization } from '../auth/auth.decorators';
import type { AuthenticatedRequest } from '../auth/auth.types';
import { ReportsService } from './reports.service';

@Controller()
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('organizations/:organizationId/admin/report')
  @RequireOrganization('admin')
  @Header('Cache-Control', 'no-store')
  adminReport(@Req() request: AuthenticatedRequest): Promise<AdminReport> {
    // O guard já validou o UUID e o vínculo; usa a organização confirmada, não o parâmetro bruto.
    return this.reports.adminReport(request.membership!.organization_id);
  }
}
