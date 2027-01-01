import type { CallbackQueryContext } from "grammy";
import { AdminService } from "~/bot/services/admin";
import type { Context } from "~/bot/types";

/**
 * A "pay:" button for choosing a subscription and a period. Forward it so admin-bot answers the query and
 * edits the message. If admin-bot gives no answer, answer the query here so the button stops spinning; the
 * update is not redelivered, since a callback query cannot be answered later.
 */
export async function paymentCallback(ctx: CallbackQueryContext<Context>) {
	if (await AdminService.payments.forwardQuery(ctx.update)) {
		return;
	}

	try {
		await ctx.answerCallbackQuery({ text: ctx.t("premium-command.query-error") });
	} catch (err) {
		console.error(`Failed to answer pay callback query ${ctx.callbackQuery.id}:\n`, err);
	}
}
