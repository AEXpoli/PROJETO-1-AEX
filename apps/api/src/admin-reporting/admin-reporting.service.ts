import { BadRequestException, ForbiddenException, Injectable, InternalServerErrorException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { adminHistorySchema, adminReportSchema, adminSnapshotSchema } from '@aex/validation';
import { SupabaseService } from '../supabase/supabase.service';
import { buildAdminReport } from './build-report';

@Injectable()
export class AdminReportingService {
  constructor(private readonly supabase: SupabaseService) {}

  private async read(admin: string, organization: string, resource: 'report' | 'history', filters: { participantId?: string | undefined; exerciseId?: string | undefined; page?: number | undefined } = {}) {
    const { data, error } = await this.supabase.client.rpc('aex_admin_read', {
      p_admin_id: admin, p_organization_id: organization, p_resource: resource,
      ...(filters.participantId ? { p_participant_id: filters.participantId } : {}),
      ...(filters.exerciseId ? { p_exercise_id: filters.exerciseId } : {}), p_page: filters.page ?? 1,
    }).retry(false).abortSignal(AbortSignal.timeout(8000));
    if (error) {
      if (error.code === 'PT403') throw new ForbiddenException('Acesso administrativo não autorizado.');
      if (error.code === 'PT404') throw new NotFoundException('Participante indisponível.');
      if (error.code === 'PT400') throw new BadRequestException('Filtros inválidos.');
      throw new ServiceUnavailableException('Não foi possível consultar os resultados.');
    }
    return data;
  }

  async report(admin: string, organization: string) {
    const snapshot = adminSnapshotSchema.safeParse(await this.read(admin, organization, 'report'));
    if (!snapshot.success) throw new InternalServerErrorException('Relatório indisponível.');
    const report = adminReportSchema.safeParse(buildAdminReport(snapshot.data, organization));
    if (!report.success) throw new InternalServerErrorException('Relatório indisponível.');
    return report.data;
  }

  async history(admin: string, organization: string, filters: { participantId?: string | undefined; exerciseId?: string | undefined; page?: number | undefined }) {
    const history = adminHistorySchema.safeParse(await this.read(admin, organization, 'history', filters));
    if (!history.success || history.data.organizationId !== organization) throw new InternalServerErrorException('Histórico indisponível.');
    return history.data;
  }
}
