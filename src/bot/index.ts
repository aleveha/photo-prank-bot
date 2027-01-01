import { limit } from "@grammyjs/ratelimiter";
import { autoQuote } from "@roziscoding/grammy-autoquote";
import { Bot } from "grammy";
import { envs } from "~/configs/envs";
import { LOCALES } from "~/configs/i18n";
import { PromoService } from "~/services/promo.service";
import { i18n } from "./configs/i18n";
import { language as languageCallback } from "./handlers/callbacks/language";
import { links as linksCallback } from "./handlers/callbacks/links";
import {
	REPORT_CALLBACK_QUERY_TRIGGER,
	reportCallback,
	reportCallbackRateLimitExceeded
} from "./handlers/callbacks/report";
import { paymentCallback } from "./handlers/callbacks/payment";
import { restrictCallbackQuery } from "./handlers/callbacks/restrict";
import { COMMANDS } from "./handlers/commands";
import { migrateToChatId } from "./handlers/events/migrate-chat";
import { myChatMember } from "./handlers/events/my-chat-member";
import { newChatMembers } from "./handlers/events/new-chat-members";
import { forwardPaymentUpdate } from "./handlers/events/payment-updates";
import { preCheckoutQuery } from "./handlers/events/pre-checkout";
import {
	DEFAULT_RATE_LIMITER_CONFIG,
	answerCallbackQuery,
	mandatorySubscriptions,
	reportChatOnly,
	skipStale,
	verification
} from "./middlewares";
import type { Context } from "./types";
import { parseModeTransformer } from "./utils/parse-mode-transformer";

export const bot = new Bot<Context>(envs.TELEGRAM_TOKEN);

// bot.api.config.use(autoRetry({ maxDelaySeconds: 60, maxRetryAttempts: 1 }));
bot.api.config.use(parseModeTransformer);

bot.use(i18n);
bot.use(autoQuote({ allowSendingWithoutReply: true }));

bot.on("my_chat_member", myChatMember);
bot.on("message:new_chat_members", newChatMembers).use(verification);
bot.on("message:migrate_to_chat_id", migrateToChatId);

bot.on("pre_checkout_query", preCheckoutQuery);
bot.on(["message:successful_payment", "message:refunded_payment"], forwardPaymentUpdate);
// Admin-bot answers the query itself, so this runs without the answerCallbackQuery middleware.
bot.callbackQuery(/^pay:/, paymentCallback);

// Skip stale updates only for what follows; payment and migration updates above are never skipped.
bot.use(skipStale);

bot.use(COMMANDS);

// TODO: replace when admin service is ready
bot.command("refs", async (ctx) => {
	const referral = ctx.msg.text.split(" ").at(1);
	if (!referral) {
		return;
	}

	const count = await PromoService.getCountByReferral(referral);
	if (!count) {
		return;
	}

	await ctx.reply(`All: ${count.all}\nPrivate: ${count.private}\nGroup: ${count.group}`);
});

bot.callbackQuery("links")
	.use(answerCallbackQuery)
	.use(limit(DEFAULT_RATE_LIMITER_CONFIG))
	.use(verification)
	.use(mandatorySubscriptions)
	.use(linksCallback);

bot.callbackQuery(new RegExp(`language:(${LOCALES.join("|")})`))
	.use(answerCallbackQuery)
	.use(limit(DEFAULT_RATE_LIMITER_CONFIG))
	.use(verification)
	.use(languageCallback);

bot.callbackQuery(REPORT_CALLBACK_QUERY_TRIGGER)
	.use(answerCallbackQuery)
	.use(
		limit({
			onLimitExceeded: reportCallbackRateLimitExceeded,
			timeFrame: 15_000,
			keyGenerator: (ctx) => `${ctx.chat?.id}_${ctx.match}`
		})
	)
	.use(verification)
	.use(reportCallback);

bot.callbackQuery([/warn:-?\d+/, /ban:-?\d+/])
	.use(answerCallbackQuery)
	.use(reportChatOnly)
	.use(restrictCallbackQuery);
