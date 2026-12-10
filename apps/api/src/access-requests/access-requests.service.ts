import { BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, InternalServerErrorException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import {
  accessRequestCreatedSchema, accessRequestDecisionSchema, accessRequestListSchema,
  accessRequestOptionsSchema, createAccessRequestSchema,
} from '@aex/validation';
import { SupabaseService } from '../supabase/supabase.service';
import { UUID_PATTERN } from '../auth/auth.types';

type Schema<T> = { safeParse(value: unknown): { success: true; data: T } | { success: false } };

// SQL details never reach the client: each SQLSTATE becomes a short, fixed message.
function rpcFailure(error: { code: string }): never {
  if (error.code === '42501') throw new ForbiddenException('Acesso não autorizado.');
  if (error.code === 'PT404') throw new NotFoundException('Solicitação ou organização indisponível.');
  if (error.code === '23505') throw new ConflictException('Sua conta já tem acesso a esta organização.');
  if (error.code === 'PT409') throw new ConflictException('Esta solicitação já foi analisada.');
  if (error.code === 'PT429') throw new HttpException('Aguarde antes de solicitar novamente.', 429);
  if (error.code === '22023') throw new BadRequestException('Solicitação inválida.');
  throw new ServiceUnavailableException('Não foi possível concluir. Tente novamente.');
}

@Injectable()
export class AccessRequestsService {
  constructor(private readonly supabase: SupabaseService) {}

  private async call<T>(fn: 'aex_access_request_options' | 'aex_request_access' | 'aex_list_access_requests' | 'aex_decide_access_request',
    args: Record<string, string | boolean>, schema: Schema<T>): Promise<T> {
    const { data, error } = await this.supabase.client.rpc(fn, args as never).retry(false).abortSignal(AbortSignal.timeout(5000));
    if (error) rpcFailure(error);
    const parsed = schema.safeParse(data);
    if (!parsed.success) throw new InternalServerErrorException('Resposta indisponível.');
    return parsed.data;
  }

  options(user: string) {
    return this.call('aex_access_request_options', { p_user: user }, accessRequestOptionsSchema);
  }

  request(user: string, body: unknown) {
    const input = createAccessRequestSchema.safeParse(body);
    if (!input.success) throw new BadRequestException('Informe somente organizationId.');
    return this.call('aex_request_access', { p_user: user, p_organization: input.data.organizationId }, accessRequestCreatedSchema);
  }

  list(admin: string, organization: string) {
    return this.call('aex_list_access_requests', { p_admin: admin, p_organization: organization }, accessRequestListSchema);
  }

  decide(admin: string, organization: string, request: string, approve: boolean) {
    if (!UUID_PATTERN.test(request)) throw new BadRequestException('Solicitação inválida.');
    return this.call('aex_decide_access_request',
      { p_admin: admin, p_organization: organization, p_request: request, p_approve: approve }, accessRequestDecisionSchema);
  }
}
