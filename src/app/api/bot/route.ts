import { BotError, webhookCallback } from "grammy";
import type { NextRequest } from "next/server";
import { bot } from "~/bot";
import { PaymentUpdateError } from "~/bot/handlers/events/payment-update-error";

const handleRequest = webhookCallback(bot, "std/http");

export async function POST(req: NextRequest) {
	try {
		await handleRequest(req);
	} catch (err) {
		const cause = err instanceof BotError ? err.error : err;
		if (cause instanceof PaymentUpdateError) {
			// Admin-bot was unavailable. A non-2xx tells Telegram to redeliver, so the update is not lost.
			console.warn("[bot] " + cause.message);
			return new Response(null, { status: 503 });
		}

		console.error("An error occurred in the bot:\n", err);
	}

	return new Response("Success!", { status: 200 });
}
