import { Body, Controller, Header, HttpCode, Param, Post, Req, UnauthorizedException } from '@nestjs/common';
import { RequireOrganization } from '../auth/auth.decorators';
import type { AuthenticatedRequest } from '../auth/auth.types';
import { AdminContentService } from './admin-content.service';

function requireAdmin(request: AuthenticatedRequest) {
  if (!request.identity || request.membership?.role !== 'admin') throw new UnauthorizedException();
}

// Só administradores criam ou arquivam exercícios. O catálogo é o mesmo para todo o aplicativo.
@Controller('organizations/:organizationId/admin/exercises')
@RequireOrganization('admin')
export class AdminContentController {
  constructor(private readonly content: AdminContentService) {}

  @Post()
  @HttpCode(201)
  @Header('Cache-Control', 'no-store')
  create(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    requireAdmin(request);
    return this.content.create(body);
  }

  @Post(':exerciseId/archive')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  archive(@Req() request: AuthenticatedRequest, @Param('exerciseId') id: string) {
    requireAdmin(request);
    return this.content.archive(id);
  }
}
