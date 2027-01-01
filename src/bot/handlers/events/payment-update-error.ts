/** Thrown when admin-bot could not accept a payment or migration update. The webhook answers 503 to it, so Telegram redelivers the update later and it is not lost. */
export class PaymentUpdateError extends Error {
	constructor(updateId: number) {
		super(`Payment update ${updateId} was not accepted by admin service`);
		this.name = "PaymentUpdateError";
	}
}
