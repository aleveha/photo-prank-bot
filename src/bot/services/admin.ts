import type { User } from "grammy/types";
import ky, { HTTPError } from "ky";
import { envs } from "~/configs/envs";

type MiniAdSendResponse = {
	code?: number;
	message: string;
	status: string;
};

type UserNames = Pick<User, "first_name" | "last_name" | "username">;

export const AdminService = {
	miniAds: {
		async send(chatId: number, options?: { type?: "greeting" | "regular"; user?: UserNames }) {
			try {
				const params = new URLSearchParams({
					type: options?.type ?? "regular"
				});
				if (options?.user) {
					const { first_name, last_name, username } = options.user;
					params.set("user", JSON.stringify({ first_name, last_name, username }));
				}

				await ky.get<MiniAdSendResponse>(
					`${envs.ADMIN_SERVICE_URL}/api/v2/mini-ads/send-to-chat/${chatId}?` + params.toString(),
					{
						headers: {
							"x-api-key": envs.ADMIN_SERVICE_API_KEY
						}
					}
				);
			} catch (err) {
				if (err instanceof HTTPError) {
					const { status } = err.response;
					console.warn(`[AdminService.miniAds.send]: HTTP ${status}:`, JSON.stringify(err.data));
					return;
				}

				console.error("[AdminService.miniAds.send]: Unknown error: ", err);
			}
		}
	}
};
