import type { User } from "grammy/types";
import ky, { HTTPError } from "ky";
import type { Update } from "grammy/types";
import { envs } from "~/configs/envs";

type MiniAdSendResponse = {
	code?: number;
	message: string;
	status: string;
};

/** Which managed payment message admin-bot should build and send to a chat. */
export type PaymentMessageType = "premium" | "paysupport" | "terms";

type PaymentMessage = {
	chatId: number;
	languageCode?: string;
	targetChatId?: number;
	type: PaymentMessageType;
	userId: number;
};

/** Active features with their end dates in ISO format. Present only while access is active. */
export type Features = {
	ads_free?: string;
};

const adminHeaders = {
	"x-api-key": envs.ADMIN_SERVICE_API_KEY
};

export const AdminService = {
	payments: {
		/**
		 * Ask admin-bot to send the managed message for a command. Admin-bot holds the copy and, for premium,
		 * sends the Stars invoice via the bot token. Returns "closed" when sales are closed to this user.
		 */
		async send(message: PaymentMessage): Promise<"sent" | "closed" | "failed"> {
			try {
				await ky.post(`${envs.ADMIN_SERVICE_URL}/api/v2/payments/send`, {
					headers: adminHeaders,
					timeout: 10_000,
					json: {
						"chat-id": message.chatId,
						"language-code": message.languageCode,
						"target-chat-id": message.targetChatId,
						type: message.type,
						"user-id": message.userId
					}
				});

				return "sent";
			} catch (err) {
				if (err instanceof HTTPError && err.response.status === 404) {
					return "closed";
				}

				console.error("[AdminService.payments.send]: Request error:", err instanceof Error ? err.message : err);
				return "failed";
			}
		},
		/**
		 * Forward an interactive update that admin-bot answers itself (a pre-checkout query, or a "pay:"
		 * callback query for choosing a subscription and period). The answer window is short, so there is no
		 * retry and no redelivery. Returns true when admin-bot answered, so the bot answers only when it did not.
		 */
		async forwardQuery(update: Update) {
			try {
				const data = await ky
					.post(`${envs.ADMIN_SERVICE_URL}/api/v2/payments/updates`, {
						headers: adminHeaders,
						json: update,
						retry: 0,
						timeout: 5_000
					})
					.json<{ status: string }>();

				return data.status === "SUCCESS";
			} catch (err) {
				console.error(
					"[AdminService.payments.forwardQuery]: Request error:",
					err instanceof Error ? err.message : err
				);
				return false;
			}
		},
		/**
		 * Forward a payment, refund or group-move update unchanged. Admin-bot records it (reporting the same
		 * update twice is safe), so retrying is safe too. Returns "unavailable" when the same update should be
		 * sent again later: the caller asks Telegram to redeliver it so it is not lost while admin-bot is down.
		 */
		async forwardUpdate(update: Update): Promise<"ok" | "rejected" | "unavailable"> {
			try {
				await ky.post(`${envs.ADMIN_SERVICE_URL}/api/v2/payments/updates`, {
					headers: adminHeaders,
					json: update,
					retry: { limit: 2, methods: ["post"] },
					timeout: 10_000
				});

				return "ok";
			} catch (err) {
				console.error(
					`[AdminService.payments.forwardUpdate]: Failed to forward update ${update.update_id}:`,
					err instanceof Error ? err.message : err
				);

				return err instanceof HTTPError && err.response.status < 500 ? "rejected" : "unavailable";
			}
		}
	},
	subscriptions: {
		/** Active features of a chat, or null when admin-bot gave no answer. */
		async get(chatId: number): Promise<Features | null> {
			try {
				const { features } = await ky
					.get(`${envs.ADMIN_SERVICE_URL}/api/v2/subscriptions/${chatId}`, {
						headers: adminHeaders,
						retry: 0,
						timeout: 3_000
					})
					.json<{ features?: Features }>();

				return features ?? null;
			} catch (err) {
				console.error(
					`[AdminService.subscriptions.get]: Request error for chat ${chatId}:`,
					err instanceof Error ? err.message : err
				);
				return null;
			}
		}
	},
	miniAds: {
		async send(chatId: number, options?: { type?: "greeting" | "regular"; user?: User }) {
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
