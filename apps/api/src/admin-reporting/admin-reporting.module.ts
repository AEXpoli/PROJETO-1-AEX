import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SupabaseModule } from '../supabase/supabase.module';
import { AdminReportingController } from './admin-reporting.controller';
import { AdminReportingService } from './admin-reporting.service';

@Module({ imports: [AuthModule, SupabaseModule], controllers: [AdminReportingController], providers: [AdminReportingService] })
export class AdminReportingModule {}
