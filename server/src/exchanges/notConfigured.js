export class ExchangeNotReady extends Error {
  constructor(exchange, step) {
    super(
      `${exchange}: "${step}" is not connected yet. Add your exchange credentials to server/.env ` +
        `and implement this call using the API document the exchange issues to your member code.`
    );
    this.status = 503;
  }
}
