import { type CommandContext, InlineKeyboard } from "grammy";
import { AdminService } from "~/bot/services/admin";
import type { Context } from "~/bot/types";
import { userToString } from "~/bot/utils/user";
import { envs } from "~/configs/envs";
import { PromoService } from "~/services/promo.service";

const PREMIUM_PAYLOAD_PREFIX = "premium_";

export default async function handler(ctx: CommandContext<Context>) {
	const payload = ctx.msg.text.split(" ").at(1);

	// A "premium_<chat id>" deep link opens the private checkout for a group the user wants to make ad-free.
	if (ctx.from && payload?.startsWith(PREMIUM_PAYLOAD_PREFIX)) {
		const targetChatId = Number(payload.slice(PREMIUM_PAYLOAD_PREFIX.length));
		if (Number.isSafeInteger(targetChatId) && targetChatId !== 0) {
			const result = await AdminService.payments.send({
				chatId: ctx.chat.id,
				languageCode: ctx.from.language_code,
				targetChatId,
				type: "premium",
				userId: ctx.from.id
			});

			// A user who cannot buy falls through to the usual greeting.
			if (result !== "closed") {
				return;
			}
		}
	} else if (payload) {
		await PromoService.add(payload, ctx.chat.id);
	}

	await AdminService.miniAds.send(ctx.chat.id, {
		type: "greeting",
		firstName: ctx.from ? userToString(ctx.from) : undefined
	});

	await ctx.reply(ctx.t("start-command.message"), {
		reply_markup: new InlineKeyboard()
			.text(ctx.t("start-command.get-links-button"), "links")
			.row()
			.url(
				ctx.t("start-command.add-to-group-chat-button"),
				`https://t.me/${envs.NEXT_PUBLIC_BOT_NAME}?startgroup=start-command`
			)
			.row()
			.url(ctx.t("start-command.privacy-policy-button"), `${envs.APP_URL}/privacy-policy`)
			.row()
			.url(ctx.t("start-command.channel-button"), `https://t.me/${envs.CHANNEL_NAME}`)
			.url(ctx.t("start-command.chat-button"), `https://t.me/${envs.CHAT_NAME}`)
	});
}
