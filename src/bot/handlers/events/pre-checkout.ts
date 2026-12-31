import type { Filter } from "grammy";
import { AdminService } from "~/bot/services/admin";
import type { Context } from "~/bot/types";

/**
 * Telegram allows ~10 seconds to confirm a purchase. Forward the query to admin-bot, which checks the
 * order and answers. If admin-bot can't be reached or declines, decline so nobody is charged.
 */
export async function preCheckoutQuery(ctx: Filter<Context, "pre_checkout_query">) {
	const result = await AdminService.payments.forwardUpdate(ctx.update);

	if (result?.ok) {
		await ctx.answerPreCheckoutQuery(true);
		return;
	}

	await ctx.answerPreCheckoutQuery(false, {
		error_message: result?.errorMessage ?? ctx.t("premium-command.pre-checkout-error")
	});
}
