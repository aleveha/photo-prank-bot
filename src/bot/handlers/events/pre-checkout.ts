import type { Filter } from "grammy";
import { AdminService } from "~/bot/services/admin";
import type { Context } from "~/bot/types";

/**
 * Telegram allows ~10 seconds to confirm a purchase. Admin-bot answers the query itself (managed mode),
 * so the bot only declines when admin-bot did not answer in time, so nobody is charged.
 */
export async function preCheckoutQuery(ctx: Filter<Context, "pre_checkout_query">) {
	if (await AdminService.payments.forwardPreCheckout(ctx.update)) {
		return;
	}

	try {
		await ctx.answerPreCheckoutQuery(false, { error_message: ctx.t("premium-command.pre-checkout-error") });
	} catch (err) {
		console.error(`Failed to decline pre-checkout query ${ctx.preCheckoutQuery.id}:\n`, err);
	}
}
