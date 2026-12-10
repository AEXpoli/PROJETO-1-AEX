import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SupabaseModule } from '../supabase/supabase.module';
import { AccessRequestsController } from './access-requests.controller';
import { AccessRequestsService } from './access-requests.service';

@Module({ imports: [AuthModule, SupabaseModule], controllers: [AccessRequestsController], providers: [AccessRequestsService] })
export class AccessRequestsModule {}
