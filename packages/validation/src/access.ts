import { z } from 'zod';
import type { AccessRequestCreated, AccessRequestDecision, AccessRequestList, AccessRequestOptions } from '@aex/types';
import { contentIdSchema } from './content';

const timestamp = z.iso.datetime({ offset: true });
const status = z.enum(['pending', 'approved', 'rejected']);

export const accessRequestOptionsSchema = z.object({
  organizations: z.array(z.object({ id: contentIdSchema, name: z.string() }).strict()),
  requests: z.array(z.object({
    id: contentIdSchema, organizationId: contentIdSchema, organizationName: z.string(), status,
    createdAt: timestamp, decidedAt: timestamp.nullable(),
  }).strict()),
}).strict() satisfies z.ZodType<AccessRequestOptions>;

export const accessRequestCreatedSchema = z.object({
  id: contentIdSchema, organizationId: contentIdSchema, status: z.literal('pending'), createdAt: timestamp,
}).strict() satisfies z.ZodType<AccessRequestCreated>;

/** The participant only chooses the organization; name and e-mail come from the verified account. */
export const createAccessRequestSchema = z.object({ organizationId: contentIdSchema }).strict();

const item = z.object({
  id: contentIdSchema, name: z.string(), email: z.string(), status,
  createdAt: timestamp, decidedAt: timestamp.nullable(), decidedBy: z.string().nullable(),
}).strict();
export const accessRequestListSchema = z.object({ pending: z.array(item), recent: z.array(item) }).strict() satisfies z.ZodType<AccessRequestList>;

export const accessRequestDecisionSchema = z.object({
  id: contentIdSchema, status: z.enum(['approved', 'rejected']), decidedAt: timestamp,
}).strict() satisfies z.ZodType<AccessRequestDecision>;
