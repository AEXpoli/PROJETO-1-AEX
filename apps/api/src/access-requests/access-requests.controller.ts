import { Body, Controller, Get, Header, HttpCode, Param, Post, Req, UnauthorizedException } from '@nestjs/common';
import { RequireOrganization } from '../auth/auth.decorators';
import type { AuthenticatedRequest } from '../auth/auth.types';
import { AccessRequestsService } from './access-requests.service';

function userId(request: AuthenticatedRequest) {
  if (!request.identity) throw new UnauthorizedException();
  return request.identity.id;
}
function adminContext(request: AuthenticatedRequest) {
  if (!request.identity || request.membership?.role !== 'admin') throw new UnauthorizedException();
  return { admin: request.identity.id, organization: request.membership.organization_id };
}

@Controller()
export class AccessRequestsController {
  constructor(private readonly requests: AccessRequestsService) {}

  // Any confirmed account, even without membership: this is how it asks to join.
  @Get('me/access-requests')
  @Header('Cache-Control', 'no-store')
  options(@Req() request: AuthenticatedRequest) {
    return this.requests.options(userId(request));
  }

  @Post('me/access-requests')
  @Header('Cache-Control', 'no-store')
  create(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.requests.request(userId(request), body);
  }

  @Get('organizations/:organizationId/access-requests')
  @RequireOrganization('admin')
  @Header('Cache-Control', 'no-store')
  list(@Req() request: AuthenticatedRequest) {
    const context = adminContext(request);
    return this.requests.list(context.admin, context.organization);
  }

  @Post('organizations/:organizationId/access-requests/:requestId/approve')
  @RequireOrganization('admin')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  approve(@Req() request: AuthenticatedRequest, @Param('requestId') id: string) {
    const context = adminContext(request);
    return this.requests.decide(context.admin, context.organization, id, true);
  }

  @Post('organizations/:organizationId/access-requests/:requestId/reject')
  @RequireOrganization('admin')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  reject(@Req() request: AuthenticatedRequest, @Param('requestId') id: string) {
    const context = adminContext(request);
    return this.requests.decide(context.admin, context.organization, id, false);
  }
}
