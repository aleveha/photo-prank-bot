import type { Filter } from "grammy";
import { AdminService } from "~/bot/services/admin";
import type { Context } from "~/bot/types";
import { migrateChat } from "~/services/chat.service";

/**
 * A basic group was upgraded to a supergroup, so its chat ID changed. Telegram delivers this on the
 * old chat with the new ID in `migrate_to_chat_id`. Move the chat's local row (language, status) and
 * forward the update so admin-bot moves any paid access to the new ID.
 */
export async function migrateToChatId(ctx: Filter<Context, "message:migrate_to_chat_id">) {
	await migrateChat(ctx.chat.id, ctx.message.migrate_to_chat_id);
	await AdminService.payments.forwardUpdate(ctx.update);
}
