import { AdminService } from "~/bot/services/admin";
import type { Context } from "~/bot/types";
import { PaymentUpdateError } from "./payment-update-error";

/**
 * A completed payment or a refund. Forward it to admin-bot, which saves it and extends or shortens access
 * in one transaction (reporting the same update twice changes nothing) and sends the managed message. If
 * admin-bot is unavailable, throw so the webhook asks Telegram to redeliver it later.
 */
export async function forwardPaymentUpdate(ctx: Context) {
	if ((await AdminService.payments.forwardUpdate(ctx.update)) === "unavailable") {
		throw new PaymentUpdateError(ctx.update.update_id);
	}
}
