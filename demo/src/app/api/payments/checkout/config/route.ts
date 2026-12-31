import { getCheckoutConfig } from '@/features/payments/server';
import { userRoute } from '@/lib/http/route';

export const GET = userRoute(async () => Response.json(getCheckoutConfig()));
