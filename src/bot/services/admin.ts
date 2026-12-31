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

/** Reply to a forwarded Telegram payment update. For a pre-checkout query it decides the answer. */
type ForwardUpdateResponse = {
	ok: boolean;
	errorMessage?: string;
};

type SubscriptionFeature = {
	feature: string;
	expiresAt: string;
};

type SubscriptionsResponse = {
	features: SubscriptionFeature[];
};

const adminHeaders = {
	"x-api-key": envs.ADMIN_SERVICE_API_KEY
};

export const AdminService = {
	payments: {
		/** Ask admin-bot to send the managed message for a command (it holds the copy and sends the invoice). */
		async send(chatId: number, type: PaymentMessageType) {
			try {
				await ky.post(`${envs.ADMIN_SERVICE_URL}/api/v2/payments/send`, {
					headers: adminHeaders,
					json: { chatId, type }
				});

				return true;
			} catch (err) {
				if (err instanceof HTTPError) {
					console.warn(
						`[AdminService.payments.send]: HTTP ${err.response.status}:`,
						JSON.stringify(err.data)
					);
					return false;
				}

				console.error("[AdminService.payments.send]: Unknown error: ", err);
				return false;
			}
		},
		/** Forward a Telegram payment update unchanged; admin-bot records it and decides pre-checkout answers. */
		async forwardUpdate(update: Update): Promise<ForwardUpdateResponse | null> {
			try {
				return await ky
					.post(`${envs.ADMIN_SERVICE_URL}/api/v2/payments/updates`, {
						headers: adminHeaders,
						json: { update }
					})
					.json<ForwardUpdateResponse>();
			} catch (err) {
				if (err instanceof HTTPError) {
					console.warn(
						`[AdminService.payments.forwardUpdate]: HTTP ${err.response.status}:`,
						JSON.stringify(err.data)
					);
					return null;
				}

				console.error("[AdminService.payments.forwardUpdate]: Unknown error: ", err);
				return null;
			}
		}
	},
	subscriptions: {
		/** Whether the chat currently has ad-free access, so forced channel subscriptions can be skipped. */
		async hasAdsFree(chatId: number) {
			try {
				const { features } = await ky
					.get(`${envs.ADMIN_SERVICE_URL}/api/v2/subscriptions/${chatId}`, {
						headers: adminHeaders
					})
					.json<SubscriptionsResponse>();

				return features.some((feature) => feature.feature === "ads_free");
			} catch (err) {
				if (err instanceof HTTPError && err.response.status === 404) {
					return false;
				}

				console.warn("[AdminService.subscriptions.hasAdsFree]: check failed, assuming no subscription:", err);
				return false;
			}
		}
	},
	miniAds: {
		async send(chatId: number, options?: { firstName?: string; type?: "greeting" | "regular" }) {
			try {
				const params = new URLSearchParams({
					type: options?.type ?? "regular"
				});
				if (options?.firstName) {
					params.set("first-name", options.firstName);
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
