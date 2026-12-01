import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { SupabaseModule } from './supabase/supabase.module';
import { AuthModule } from './auth/auth.module';
import { ContentModule } from './content/content.module';
import { AttemptsModule } from './attempts/attempts.module';
import { AdminReportingModule } from './admin-reporting/admin-reporting.module';

@Module({ imports: [HealthModule, SupabaseModule, AuthModule, ContentModule, AttemptsModule, AdminReportingModule] })
export class AppModule {}
