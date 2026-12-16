export type AccessRequestStatus = 'pending' | 'approved' | 'rejected';

/** What a signed-in account without access sees: organizations to ask and its latest request per organization. */
export interface AccessRequestOptions {
  organizations: { id: string; name: string }[];
  requests: {
    id: string; organizationId: string; organizationName: string; status: AccessRequestStatus;
    createdAt: string; decidedAt: string | null;
  }[];
}
export interface AccessRequestCreated { id: string; organizationId: string; status: 'pending'; createdAt: string }

/** Administrative view, restricted to admins of the organization. */
export interface AccessRequestItem {
  id: string; name: string; email: string; status: AccessRequestStatus;
  createdAt: string; decidedAt: string | null; decidedBy: string | null;
}
export interface AccessRequestList { pending: AccessRequestItem[]; recent: AccessRequestItem[] }
export interface AccessRequestDecision { id: string; status: 'approved' | 'rejected'; decidedAt: string }
