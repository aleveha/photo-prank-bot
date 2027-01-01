import type { CommandContext } from "grammy";
import { AdminService } from "~/bot/services/admin";
import type { Context } from "~/bot/types";

export default async function handler(ctx: CommandContext<Context>) {
	if (!ctx.from) {
		return;
	}

	await AdminService.payments.send({
		chatId: ctx.chat.id,
		languageCode: ctx.from.language_code,
		type: "paysupport",
		userId: ctx.from.id
	});
}
