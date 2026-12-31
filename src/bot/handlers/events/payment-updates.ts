import type { Context } from "~/bot/types";
import { AdminService } from "~/bot/services/admin";

/**
 * A completed payment or a refund. Forward it to admin-bot, which saves it and extends or shortens access
 * in one transaction (reporting the same update twice changes nothing) and sends the managed message.
 */
export async function forwardPaymentUpdate(ctx: Context) {
	await AdminService.payments.forwardUpdate(ctx.update);
}
