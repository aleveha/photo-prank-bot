import type { NextFunction } from "grammy";
import type { Context } from "~/bot/types";

const ONE_MINUTE_SECONDS = 60;

/**
 * Telegram keeps updates while the bot is down and delivers them on restart. Without this, the bot would
 * answer all of them at once. Payment and migration updates are handled before this middleware, so they
 * are never skipped.
 */
export async function skipStale(ctx: Context, next: NextFunction) {
	const sentAt = ctx.message?.date ?? ctx.messageReaction?.date;
	if (sentAt !== undefined && Date.now() / 1000 - sentAt > ONE_MINUTE_SECONDS) {
		return;
	}

	await next();
}
