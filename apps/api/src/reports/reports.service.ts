import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { AdminReport } from '@aex/types';
import { adminReportSchema } from '@aex/validation';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class ReportsService {
  constructor(private readonly supabase: SupabaseService) {}

  /** Chamado somente depois de o OrganizationGuard confirmar o papel admin na organização. */
  async adminReport(organizationId: string): Promise<AdminReport> {
    const { data, error } = await this.supabase.client
      .rpc('aex_admin_report', { p_organization_id: organizationId })
      .retry(false)
      .abortSignal(AbortSignal.timeout(5000));
    if (error) {
      if (error.code === 'PT404') throw new NotFoundException('Organização não encontrada.');
      // Nunca propagar detalhes do banco para o cliente ou para os logs.
      throw new ServiceUnavailableException('Relatório temporariamente indisponível.');
    }
    const parsed = adminReportSchema.safeParse(data);
    if (!parsed.success)
      throw new InternalServerErrorException('Relatório administrativo inválido.');
    return parsed.data;
  }
}
