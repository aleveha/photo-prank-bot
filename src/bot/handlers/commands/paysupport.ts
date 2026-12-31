import type { CommandContext } from "grammy";
import { AdminService } from "~/bot/services/admin";
import type { Context } from "~/bot/types";

export default async function handler(ctx: CommandContext<Context>) {
	await AdminService.payments.send(ctx.chat.id, "paysupport");
}
