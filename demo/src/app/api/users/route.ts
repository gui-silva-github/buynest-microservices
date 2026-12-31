import { createUserSchema } from '@/features/auth/schemas';
import { createMember } from '@/features/auth/server';
import { listUsers } from '@/features/users/server';
import { pagingSchema } from '@/lib/http/paging';
import { adminRoute, created, readBody, readQuery } from '@/lib/http/route';

export const GET = adminRoute(async ({ request, db }) =>
  Response.json(await listUsers(db, readQuery(request, pagingSchema))),
);

export const POST = adminRoute(async ({ request, user }) =>
  created(await createMember(user.tenantId, await readBody(request, createUserSchema))),
);
