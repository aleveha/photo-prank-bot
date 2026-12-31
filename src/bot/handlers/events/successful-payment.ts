import type { Filter } from "grammy";
import { AdminService } from "~/bot/services/admin";
import type { Context } from "~/bot/types";

/**
 * Telegram reports a completed payment. Forward it to admin-bot, which saves it and extends access in
 * one transaction (reporting the same payment twice changes nothing) and sends the confirmation message.
 */
export async function successfulPayment(ctx: Filter<Context, "message:successful_payment">) {
	await AdminService.payments.forwardUpdate(ctx.update);
}
